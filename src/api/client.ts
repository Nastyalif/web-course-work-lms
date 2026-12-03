import createClient, { type Middleware } from 'openapi-fetch';
import type { components, paths } from './schema';

export type Problem = components['schemas']['Problem'];

export class ApiError extends Error {
  readonly problem: Problem;

  constructor(problem: Problem) {
    super(problem.title);
    this.problem = problem;
  }
}

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) {
          return false;
        }
        const body = (await response.json()) as { accessToken: string };
        setAccessToken(body.accessToken);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (accessToken) {
      request.headers.set('Authorization', `Bearer ${accessToken}`);
    }
    return request;
  },
  async onResponse({ request, response }) {
    if (response.status === 401 && !request.headers.has('X-Refresh-Retry')) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        const retryRequest = request.clone();
        retryRequest.headers.set('X-Refresh-Retry', '1');
        if (accessToken) {
          retryRequest.headers.set('Authorization', `Bearer ${accessToken}`);
        }
        return fetch(retryRequest);
      }
    }
    return response;
  },
};

export const apiClient = createClient<paths>({ baseUrl: '/api', credentials: 'include' });
apiClient.use(authMiddleware);

export async function restoreSession(): Promise<boolean> {
  return refreshAccessToken();
}

export function unwrapResponse<T>(result: { data?: T; error?: Problem }): T {
  if (result.error) {
    throw new ApiError(result.error);
  }
  if (result.data === undefined) {
    throw new Error('Порожня відповідь сервера.');
  }
  return result.data;
}
