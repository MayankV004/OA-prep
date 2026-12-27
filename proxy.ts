import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Redis } from '@upstash/redis';

// Reuse HTTP-based Redis client across requests within the same runtime instance
let cachedRedis: Redis | null | undefined;
function getRedis(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;
  if (!process.env.UPSTASH_REDIS_REST_URL) {
    cachedRedis = null;
    return null;
  }
  cachedRedis = Redis.fromEnv();
  return cachedRedis;
}

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 100;    // 100 requests per minute per IP
const REDIS_TIMEOUT_MS = 400;

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/focus',
  '/review',
  '/profile',
  '/subjects',
  '/dsa',
  '/interview',
  '/cheatsheets',
  '/non-standard',
  '/cp',
  '/advanced',
  '/search',
  '/admin',
];

const PROTECTED_OA_RUNNER_RE = /^\/oa\/[^/]+\/(test|report)(\/|$)/;

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // ── Rate limiting for API routes ────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    const cfConnectingIp = request.headers.get('cf-connecting-ip');
    const xRealIp = request.headers.get('x-real-ip');
    const xForwardedFor = request.headers.get('x-forwarded-for');

    let ip = '127.0.0.1';
    if (cfConnectingIp) ip = cfConnectingIp.trim();
    else if (xRealIp) ip = xRealIp.trim();
    else if (xForwardedFor) ip = xForwardedFor.split(',')[0].trim();

    // Skip remote Redis HTTP round-trip in local dev (per-route checks in lib/rate-limit.ts still run)
    const redis = process.env.NODE_ENV === 'production' ? getRedis() : null;

    if (redis) {
      try {
        // Single pipelined HTTP round-trip with short timeout so Redis never stalls API calls
        const redisKey = `proxy:rl:${ip}`;
        const pipe = redis.pipeline();
        pipe.incr(redisKey);
        pipe.pttl(redisKey);
        const result = await Promise.race([
          pipe.exec<[number, number]>(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), REDIS_TIMEOUT_MS)),
        ]);

        if (result) {
          const [count, ttlMs] = result;
          if (count === 1 || ttlMs < 0) {
            void redis.pexpire(redisKey, WINDOW_MS).catch(() => {});
          }

          if (count > MAX_REQUESTS) {
            const retryAfter = Math.ceil(Math.max(ttlMs, WINDOW_MS) / 1000);
            return NextResponse.json(
              { error: { message: 'Too many requests' } },
              { status: 429, headers: { 'Retry-After': retryAfter.toString() } }
            );
          }
        }
      } catch {
        // Fail open on transient Redis errors so legitimate API traffic keeps flowing
      }
    }
  }

  // ── Server-side auth check for protected application routes ─────────────────
  const isProtected =
    PROTECTED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    ) || PROTECTED_OA_RUNNER_RE.test(pathname);

  if (isProtected) {
    const sessionToken =
      request.cookies.get('better-auth.session_token')?.value ||
      request.cookies.get('__Secure-better-auth.session_token')?.value;

    if (!sessionToken) {
      const signInUrl = new URL('/sign-in', request.url);
      signInUrl.searchParams.set('redirectTo', pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/api/:path*',
    '/dashboard/:path*',
    '/focus/:path*',
    '/review/:path*',
    '/profile/:path*',
    '/oa/:path*',
    '/subjects/:path*',
    '/dsa/:path*',
    '/interview/:path*',
    '/cheatsheets/:path*',
    '/non-standard/:path*',
    '/cp/:path*',
    '/advanced/:path*',
    '/search/:path*',
    '/admin/:path*',
  ],
};
