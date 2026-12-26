import { APIError, betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { MongoClient } from 'mongodb';
import { env } from '@/lib/config';
import { traceSpan } from '@/lib/telemetry/tracer';
import { recordHttpRequest } from '@/lib/telemetry/metrics';
import { logger } from '@/lib/telemetry/logger';
import crypto from 'crypto';

/**
 * BetterAuth's `mongodbAdapter` requires a `Db` instance synchronously at module
 * initialization, before `await dbConnect()` in `lib/db.ts` has run (where
 * `mongoose.connection.getClient()` is still `undefined`). We therefore maintain
 * a dedicated `MongoClient` cached on `globalThis` so Next.js dev HMR reloads
 * never leak duplicate pools, and bound `maxPoolSize` alongside Mongoose's pool.
 */
const globalForAuth = globalThis as typeof globalThis & {
  __betterAuthMongoClient?: MongoClient;
};

const client =
  globalForAuth.__betterAuthMongoClient ??
  (globalForAuth.__betterAuthMongoClient = new MongoClient(env.MONGODB_URI, {
    maxPoolSize: 5,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 5_000,
  }));

export const auth = betterAuth({
  database: mongodbAdapter(client.db(env.MONGODB_DB)),
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    storage: 'database',
    customRules: {
      '/sign-in/email': {
        window: 60,
        max: 5,
      },
      '/sign-up/email': {
        window: 60,
        max: 5,
      },
    },
  },
  emailAndPassword: { 
    enabled: true, 
    autoSignIn: true 
  },
  socialProviders: {
    github: {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    },
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
  user: {
    additionalFields: {
      role: { type: 'string', defaultValue: 'user', input: false },
      disabled: { type: 'boolean', defaultValue: false, input: false },
      lastSeenAt: { type: 'date', required: false, input: false },
      invitedBy: { type: 'string', required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const { getSiteSettings } = await import('@/lib/site-settings');
          const settings = await getSiteSettings();
          if (settings.signupsOpen && !settings.inviteOnly) {
            return { data: user };
          }

          const { Invite } = await import('@/models/invite');
          const normalizedEmail = typeof user.email === 'string' ? user.email.toLowerCase().trim() : '';
          const hasValidInvite = normalizedEmail
            ? Boolean(
                await Invite.exists({
                  email: normalizedEmail,
                  status: 'pending',
                  expiresAt: { $gt: new Date() },
                })
              )
            : false;

          if (!hasValidInvite) {
            const message = !settings.signupsOpen
              ? 'New sign-ups are currently closed.'
              : 'Sign-ups are currently invite-only. Please use an invitation link.';
            throw new APIError('FORBIDDEN', { message });
          }

          return { data: user };
        },
      },
    },
  },
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL || env.NEXT_PUBLIC_APP_URL,
  trustedOrigins: [
    'http://localhost:3000',
    ...(env.NEXT_PUBLIC_APP_URL ? [env.NEXT_PUBLIC_APP_URL] : []),
    ...(env.BETTER_AUTH_URL ? [env.BETTER_AUTH_URL] : []),
  ],
});

function hashUserRef(id: string): string {
  return crypto.createHash('sha256').update(id).digest('hex').substring(0, 12);
}

type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;

interface SessionUserFields {
  disabled?: boolean;
  emailVerified?: boolean;
  role?: 'admin' | 'user';
}

interface CachedSession {
  userId: string;
  session: AuthSession;
  expiresAt: number;
}

/**
 * In-process session cache (60s TTL, max 5,000 entries).
 *
 * Tradeoff: avoids hitting MongoDB on every authenticated API request, at the
 * cost of up to 60s staleness on `role` or `disabled` changes across separate
 * serverless isolates. Call `invalidateUserSessionCache(userId)` on admin role
 * or disable mutations to clear the current isolate immediately.
 */
const sessionCache = new Map<string, CachedSession>();
const SESSION_CACHE_TTL_MS = 60 * 1000; // 60 seconds

export function invalidateUserSessionCache(userId: string): number {
  let removed = 0;
  for (const [key, entry] of sessionCache.entries()) {
    if (entry.userId === userId) {
      sessionCache.delete(key);
      removed++;
    }
  }
  return removed;
}

async function getCachedSession(req: Request) {
  const cookie = req.headers.get('cookie') || '';
  const authHeader = req.headers.get('authorization') || '';
  if (!cookie && !authHeader) return null;

  const key = crypto.createHash('sha256').update(`${cookie}:${authHeader}`).digest('hex');
  const now = Date.now();
  const cached = sessionCache.get(key);

  if (cached && cached.expiresAt > now) {
    return cached.session;
  }

  const session = await auth.api.getSession({ headers: req.headers });
  if (session?.user?.id) {
    if (sessionCache.size > 5000) {
      const oldestKey = sessionCache.keys().next().value;
      if (oldestKey) sessionCache.delete(oldestKey);
    }
    sessionCache.set(key, {
      userId: session.user.id,
      session,
      expiresAt: now + SESSION_CACHE_TTL_MS,
    });
  } else {
    sessionCache.delete(key);
  }

  return session;
}

function buildErrorResponse(
  req: Request,
  pathname: string,
  startTime: number,
  err: unknown,
  hashedUser?: string
): Response {
  const errObj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : null;
  const rawStatus = typeof errObj?.status === 'number' ? errObj.status : 500;
  const isClientHttpError = rawStatus >= 400 && rawStatus < 500;
  const status = isClientHttpError ? rawStatus : 500;
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof errObj?.message === 'string'
        ? errObj.message
        : 'Internal server error';
  const durationMs = Date.now() - startTime;
  const requestId = req.headers.get('x-request-id') || crypto.randomUUID();

  recordHttpRequest(req.method, pathname, status, durationMs);
  logger.error('API request failed', {
    method: req.method,
    path: pathname,
    status,
    requestId,
    error: rawMessage,
    ...(err instanceof Error && err.stack ? { stack: err.stack } : {}),
    ...(hashedUser ? { userHash: hashedUser } : {}),
  });

  if (!isClientHttpError) {
    return Response.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error',
          requestId,
        },
      },
      {
        status: 500,
        headers: { 'x-request-id': requestId },
      }
    );
  }

  return Response.json(
    { error: { code: status.toString(), message: rawMessage } },
    { status }
  );
}

export async function withAuth<T>(
  req: Request,
  fn: (ctx: { userId: string; role: 'admin' | 'user' }) => Promise<T>
): Promise<Response> {
  const url = new URL(req.url);
  const startTime = Date.now();

  return traceSpan(`api:${req.method} ${url.pathname}`, async (span) => {
    span.setAttribute('http.method', req.method);
    span.setAttribute('http.target', url.pathname);

    const session = await getCachedSession(req);
    
    if (!session?.user?.id) {
      recordHttpRequest(req.method, url.pathname, 401, Date.now() - startTime);
      return Response.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 });
    }
    
    const userMeta = session.user as typeof session.user & SessionUserFields;

    if (userMeta.disabled) {
      recordHttpRequest(req.method, url.pathname, 403, Date.now() - startTime);
      return Response.json({ error: { code: 'FORBIDDEN', message: 'Account disabled' } }, { status: 403 });
    }

    if (!userMeta.emailVerified) {
      recordHttpRequest(req.method, url.pathname, 403, Date.now() - startTime);
      return Response.json({ error: { code: 'EMAIL_NOT_VERIFIED', message: 'Email address not verified. Please verify your email address to continue.' } }, { status: 403 });
    }

    const hashedUser = hashUserRef(session.user.id);
    span.setAttribute('user.id_hash', hashedUser);
    
    try {
      const result = await fn({ userId: session.user.id, role: userMeta.role });
      const durationMs = Date.now() - startTime;
      recordHttpRequest(req.method, url.pathname, 200, durationMs);

      if (result instanceof Response || (result && typeof result === 'object' && 'headers' in result && 'status' in result)) {
        const resp = result as Response;
        if (!resp.headers.has('Cache-Control')) {
          resp.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        }
        return resp;
      }
      return Response.json(result, {
        headers: {
          'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        },
      });
    } catch (err: unknown) {
      return buildErrorResponse(req, url.pathname, startTime, err, hashedUser);
    }
  });
}

export function withRole<T>(
  req: Request,
  role: 'admin',
  fn: (ctx: { userId: string; role: 'admin' }) => Promise<T>
) {
  return withAuth(req, async (ctx) => {
    if (ctx.role !== role) {
      throw { status: 403, message: 'Forbidden: Insufficient permissions' };
    }
    return fn({ userId: ctx.userId, role });
  });
}

/**
 * Explicit wrapper for intentionally unauthenticated or custom-verified routes
 * (e.g. webhooks, cron endpoints, public catalog/stats). Makes public exposure
 * deliberate and searchable while ensuring consistent telemetry & sanitized 500s.
 */
export async function withPublic<T>(
  req: Request,
  purpose: string,
  fn: () => Promise<T>
): Promise<Response> {
  const url = new URL(req.url);
  const startTime = Date.now();

  return traceSpan(`api:public:${req.method} ${url.pathname}`, async (span) => {
    span.setAttribute('http.method', req.method);
    span.setAttribute('http.target', url.pathname);
    span.setAttribute('auth.public_purpose', purpose);

    try {
      const result = await fn();
      const durationMs = Date.now() - startTime;
      if (result instanceof Response || (result && typeof result === 'object' && 'headers' in result && 'status' in result)) {
        const resp = result as Response;
        recordHttpRequest(req.method, url.pathname, resp.status, durationMs);
        return resp;
      }
      recordHttpRequest(req.method, url.pathname, 200, durationMs);
      return Response.json(result);
    } catch (err: unknown) {
      return buildErrorResponse(req, url.pathname, startTime, err);
    }
  });
}

