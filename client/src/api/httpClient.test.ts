import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, configureHttpClient } from './httpClient';

describe('httpClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    configureHttpClient({ getToken: () => null });
  });

  it('injects Authorization Bearer header when token is available', async () => {
    configureHttpClient({ getToken: () => 'jwt-demo-token' });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ items: [], meta: { total: 0 } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await apiRequest('/v1/courses', { query: { page: 2, level: 'beginner' } });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/v1/courses?page=2&level=beginner');
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer jwt-demo-token',
    );
  });

  it.each([
    [400, ['title should not be empty'], '/v1/courses'],
    [401, 'Falta un JWT válido', '/v1/auth/me'],
    [403, 'El rol no puede crear cursos', '/v1/courses'],
    [404, 'Course 999 not found', '/v1/courses/999'],
  ])(
    'throws ApiError with status %i and parsed backend messages',
    async (statusCode, message, path) => {
      const onUnauthorized = vi.fn();
      configureHttpClient({
        getToken: () => 'active-token',
        onUnauthorized,
      });

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            statusCode,
            message,
            path,
            timestamp: '2026-12-13T12:00:00.000Z',
          }),
          {
            status: statusCode,
            headers: { 'content-type': 'application/json' },
          },
        ),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(apiRequest(path)).rejects.toMatchObject({
        name: 'ApiError',
        statusCode,
        path,
      });

      try {
        await apiRequest(path);
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        const apiErr = err as ApiError;
        expect(apiErr.messages.length).toBeGreaterThan(0);
      }

      if (statusCode === 401) {
        expect(onUnauthorized).toHaveBeenCalled();
      } else {
        expect(onUnauthorized).not.toHaveBeenCalled();
      }
    },
  );
});
