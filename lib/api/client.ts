/**
 * Base fetch wrapper for all internal API calls.
 *
 * Normalizes error handling (ApiError with status, code, and optional payload),
 * supports `json` body serialization, handles 204 responses, and provides
 * consistent 401 redirect behavior in browser sessions.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiFetchOptions extends RequestInit {
  /** Automatically serialize as JSON and set Content-Type: application/json */
  json?: unknown;
  /** Redirect to /sign-in on 401 responses in browser contexts (default: true) */
  redirectOn401?: boolean;
}

const AUTH_ROUTE_PREFIXES = ['/sign-in', '/sign-up', '/verify-email', '/invite'];

export async function apiFetch<T>(
  url: string,
  options?: ApiFetchOptions
): Promise<T> {
  const { json, redirectOn401 = true, headers: initHeaders, body: initBody, ...rest } =
    options ?? {};

  const headers = new Headers(initHeaders);
  let body = initBody;

  if (json !== undefined) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    body = JSON.stringify(json);
  }

  const res = await fetch(url, {
    ...rest,
    headers,
    body,
  });

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    let code: string | undefined;
    let parsedBody: unknown;

    try {
      parsedBody = await res.json();
      if (parsedBody && typeof parsedBody === 'object') {
        const obj = parsedBody as {
          message?: unknown;
          code?: unknown;
          error?: unknown;
        };
        const errObj =
          obj.error && typeof obj.error === 'object'
            ? (obj.error as { message?: unknown; code?: unknown })
            : undefined;
        if (typeof errObj?.message === 'string') {
          message = errObj.message;
        } else if (typeof obj.message === 'string') {
          message = obj.message;
        } else if (typeof obj.error === 'string') {
          message = obj.error;
        }
        if (typeof errObj?.code === 'string') {
          code = errObj.code;
        } else if (typeof obj.code === 'string') {
          code = obj.code;
        }
      }
    } catch {
      // response body wasn't JSON — use default message
    }

    if (
      res.status === 401 &&
      redirectOn401 &&
      typeof window !== 'undefined' &&
      !AUTH_ROUTE_PREFIXES.some((prefix) => window.location.pathname.startsWith(prefix))
    ) {
      const returnTo = `${window.location.pathname}${window.location.search}`;
      window.location.assign(`/sign-in?redirectTo=${encodeURIComponent(returnTo)}`);
    }

    throw new ApiError(res.status, message, code, parsedBody);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}
