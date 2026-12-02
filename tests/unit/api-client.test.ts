import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiFetch, ApiError } from '@/lib/api/client';

describe('apiFetch client (lib/api/client.ts)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('serializes json option with Content-Type header and parses response JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, id: '123' }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);

    const data = await apiFetch<{ ok: boolean; id: string }>('/api/test', {
      method: 'POST',
      json: { hello: 'world' },
    });

    expect(data).toEqual({ ok: true, id: '123' });
    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Headers).get('Content-Type')).toBe('application/json');
    expect(init.body).toBe('{"hello":"world"}');
  });

  it('parses both { error: { code, message } } and { message } error shapes into ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: 'FORBIDDEN', message: 'Upgrade required' } }),
          { status: 403 }
        )
      )
    );

    await expect(apiFetch('/api/pro')).rejects.toMatchObject({
      name: 'ApiError',
      status: 403,
      code: 'FORBIDDEN',
      message: 'Upgrade required',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Invalid promo', code: 'BAD_PROMO' }), {
          status: 400,
        })
      )
    );

    try {
      await apiFetch('/api/promo/validate');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(400);
      expect((err as ApiError).code).toBe('BAD_PROMO');
      expect((err as ApiError).message).toBe('Invalid promo');
    }
  });

  it('handles 204 No Content without failing JSON parse', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const result = await apiFetch<void>('/api/items/1', { method: 'DELETE' });
    expect(result).toBeUndefined();
  });

  it('redirects to /sign-in on 401 by default in browser, and skips redirect when redirectOn401 is false', async () => {
    const assignMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        pathname: '/dashboard',
        search: '?tab=stats',
        assign: assignMock,
      },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }), {
          status: 401,
        })
      )
    );

    await expect(apiFetch('/api/dashboard/stats')).rejects.toMatchObject({ status: 401 });
    expect(assignMock).toHaveBeenCalledWith(
      '/sign-in?redirectTo=%2Fdashboard%3Ftab%3Dstats'
    );

    assignMock.mockClear();
    await expect(
      apiFetch('/api/dashboard/stats', { redirectOn401: false })
    ).rejects.toMatchObject({ status: 401 });
    expect(assignMock).not.toHaveBeenCalled();
  });
});
