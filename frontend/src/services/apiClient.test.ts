import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { apiClient, ApiError } from './apiClient';

describe('ApiClient', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    apiClient.setAuthToken(null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('injects authorization bearer header when token is set', async () => {
    apiClient.setAuthToken('test-jwt-token');

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 'UP' }),
    });
    globalThis.fetch = mockFetch;

    await apiClient.getHealth();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('/api/health');
    expect((options.headers as Headers).get('Authorization')).toBe('Bearer test-jwt-token');
  });

  it('throws ApiError when response is not ok', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ message: 'Resource not found' }),
    });
    globalThis.fetch = mockFetch;

    await expect(apiClient.getProfile()).rejects.toThrow(ApiError);
  });

  it('fetches memories with tripId query param when provided', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    });
    globalThis.fetch = mockFetch;

    await apiClient.getMemories('trip-uuid-123');

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/memories?tripId=trip-uuid-123',
      expect.any(Object)
    );
  });
});
