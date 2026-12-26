import { describe, it, expect, vi, beforeEach } from 'vitest';
const mockGetSession = vi.fn();

vi.mock('better-auth', () => ({
  APIError: class APIError extends Error {
    constructor(public status: string, public body?: { message?: string }) {
      super(body?.message ?? status);
    }
  },
  betterAuth: vi.fn(() => ({
    api: {
      getSession: (...args: any[]) => mockGetSession(...args),
    },
  })),
}));

vi.mock('better-auth/adapters/mongodb', () => ({
  mongodbAdapter: vi.fn(),
}));

vi.mock('mongodb', () => {
  return {
    MongoClient: class {
      db() {
        return {};
      }
    },
  };
});

import { withAuth, withRole, invalidateUserSessionCache } from '@/lib/auth';
import { logger } from '@/lib/telemetry/logger';

describe('Auth & Role API Route Gate (lib/auth.ts)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests with 401 Unauthorized', async () => {
    mockGetSession.mockResolvedValue(null as any);

    const req = new Request('http://localhost:3000/api/protected');
    const handler = vi.fn();

    const response = await withAuth(req, handler);
    expect(response.status).toBe(401);

    const body = await response.json();
    expect(body.error.code).toBe('UNAUTHORIZED');
    expect(handler).not.toHaveBeenCalled();
  });

  it('rejects requests from disabled accounts with 403 Forbidden', async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_disabled',
        email: 'disabled@test.com',
        emailVerified: true,
        disabled: true,
      },
      session: { id: 'sess_1' },
    } as any);

    const req = new Request('http://localhost:3000/api/protected', {
      headers: { cookie: 'session_token=disabled_tok' },
    });
    const handler = vi.fn();

    const response = await withAuth(req, handler);
    expect(response.status).toBe(403);

    const body = await response.json();
    expect(body.error.code).toBe('FORBIDDEN');
    expect(handler).not.toHaveBeenCalled();
  });

  it('rejects requests from unverified email accounts with 403 EMAIL_NOT_VERIFIED', async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_unverified',
        email: 'unverified@test.com',
        emailVerified: false,
        disabled: false,
        role: 'user',
      },
      session: { id: 'sess_unverified' },
    } as any);

    const req = new Request('http://localhost:3000/api/protected', {
      headers: { cookie: 'session_token=unverified_tok' },
    });
    const handler = vi.fn();

    const response = await withAuth(req, handler);
    expect(response.status).toBe(403);

    const body = await response.json();
    expect(body.error.code).toBe('EMAIL_NOT_VERIFIED');
    expect(handler).not.toHaveBeenCalled();
  });

  it('preserves explicit 4xx client errors thrown inside withAuth', async () => {
    const loggerErrorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_404',
        email: 'user@test.com',
        emailVerified: true,
        disabled: false,
        role: 'user',
      },
      session: { id: 'sess_404' },
    } as any);

    const req = new Request('http://localhost:3000/api/missing', {
      headers: { cookie: 'session_token=tok_404' },
    });

    const response = await withAuth(req, async () => {
      throw { status: 404, message: 'Assessment not found' };
    });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: '404', message: 'Assessment not found' },
    });

    loggerErrorSpy.mockRestore();
  });

  it('allows authenticated users to execute handler', async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_active',
        email: 'student@test.com',
        emailVerified: true,
        disabled: false,
        role: 'user',
      },
      session: { id: 'sess_2' },
    } as any);

    const req = new Request('http://localhost:3000/api/protected', {
      headers: { cookie: 'session_token=active_tok' },
    });
    const handler = vi.fn().mockResolvedValue({ success: true, data: 'hello' });

    const response = await withAuth(req, handler);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body).toEqual({ success: true, data: 'hello' });
    expect(handler).toHaveBeenCalledWith({ userId: 'usr_active', role: 'user' });
  });

  it('enforces withRole("admin") by rejecting non-admin users with 403', async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_regular',
        email: 'regular@test.com',
        emailVerified: true,
        role: 'user',
      },
      session: { id: 'sess_3' },
    } as any);

    const req = new Request('http://localhost:3000/api/admin/only', {
      headers: { cookie: 'session_token=regular_tok' },
    });
    const handler = vi.fn();

    const response = await withRole(req, 'admin', handler);
    expect(response.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it('allows admin users through withRole("admin")', async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_admin',
        email: 'admin@test.com',
        emailVerified: true,
        role: 'admin',
      },
      session: { id: 'sess_4' },
    } as any);

    const req = new Request('http://localhost:3000/api/admin/only', {
      headers: { cookie: 'session_token=admin_tok' },
    });
    const handler = vi.fn().mockResolvedValue({ adminSuccess: true });

    const response = await withRole(req, 'admin', handler);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.adminSuccess).toBe(true);
    expect(handler).toHaveBeenCalledWith({ userId: 'usr_admin', role: 'admin' });
  });

  it('sanitizes unexpected 500 error messages, returns a requestId, and logs the real error', async () => {
    const loggerErrorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_err',
        email: 'user@test.com',
        emailVerified: true,
        disabled: false,
        role: 'user',
      },
      session: { id: 'sess_err' },
    } as any);

    const req = new Request('http://localhost:3000/api/boom', {
      headers: { cookie: 'session_token=boom_tok', 'x-request-id': 'req-corr-123' },
    });

    const response = await withAuth(req, async () => {
      throw new Error('MongoServerError: secret connection string mongodb://admin:pw@db');
    });

    expect(response.status).toBe(500);
    expect(response.headers.get('x-request-id')).toBe('req-corr-123');
    const body = await response.json();
    expect(body).toEqual({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
        requestId: 'req-corr-123',
      },
    });
    expect(JSON.stringify(body)).not.toContain('MongoServerError');
    expect(JSON.stringify(body)).not.toContain('mongodb://');
    expect(loggerErrorSpy).toHaveBeenCalledWith(
      'API request failed',
      expect.objectContaining({
        status: 500,
        requestId: 'req-corr-123',
        error: 'MongoServerError: secret connection string mongodb://admin:pw@db',
      })
    );

    loggerErrorSpy.mockRestore();
  });

  it('evicts cached sessions for a user via invalidateUserSessionCache', async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: 'usr_cached',
        email: 'cached@test.com',
        emailVerified: true,
        disabled: false,
        role: 'user',
      },
      session: { id: 'sess_cached' },
    } as any);

    const req = new Request('http://localhost:3000/api/cached', {
      headers: { cookie: 'session_token=cached_tok_unique' },
    });

    await withAuth(req, async () => ({ ok: true }));
    await withAuth(req, async () => ({ ok: true }));
    expect(mockGetSession).toHaveBeenCalledTimes(1);

    const removed = invalidateUserSessionCache('usr_cached');
    expect(removed).toBeGreaterThanOrEqual(1);

    await withAuth(req, async () => ({ ok: true }));
    expect(mockGetSession).toHaveBeenCalledTimes(2);
  });
});
