const API_BASE = '/api';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
/** Paths whose 401 answer means "wrong input", not "your session ended". */
const AUTH_PATHS = new Set(['/auth/login', '/auth/register', '/auth/me']);
export const SESSION_ENDED_EVENT = 'barbel:session-ended';

/** API error with the HTTP status and, for form requests, a message per field. */
export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields || {};
  }
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      // Requests that change data carry this header; the server refuses them without it (CSRF guard).
      ...(SAFE_METHODS.has(method) ? {} : { 'X-BARBEL-Request': '1' }),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    // Signed in, but the server ended the session (password changed elsewhere, sign-out in another tab).
    if (response.status === 401 && !AUTH_PATHS.has(path)) window.dispatchEvent(new CustomEvent(SESSION_ENDED_EVENT, { detail: payload.message }));
    throw new ApiError(payload.message || `İstek başarısız oldu (${response.status})`, response.status, payload.fields);
  }
  return payload;
}
