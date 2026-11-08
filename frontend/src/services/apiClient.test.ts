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

  it('calls /api/users/profile for getProfile', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'usr-1', email: 'test@example.com' }),
    });
    globalThis.fetch = mockFetch;

    await apiClient.getProfile();

    expect(mockFetch).toHaveBeenCalledWith('/api/users/profile', expect.any(Object));
  });

  it('creates trip via POST /api/trips', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        id: 't-1',
        title: 'Balkans Roadtrip',
        startDate: '2026-07-01',
      }),
    });
    globalThis.fetch = mockFetch;

    const result = await (apiClient as any).createTrip({
      title: 'Balkans Roadtrip',
      description: 'Summer driving across coastal Croatia',
      startDate: '2026-07-01',
    });

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/trips',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          title: 'Balkans Roadtrip',
          description: 'Summer driving across coastal Croatia',
          startDate: '2026-07-01',
        }),
      })
    );
    expect(result.id).toBe('t-1');
  });

  it('updates memory via PUT /api/memories/:id', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'mem-1', title: 'Updated Title' }),
    });
    globalThis.fetch = mockFetch;

    await (apiClient as any).updateMemory('mem-1', { title: 'Updated Title' });

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/memories/mem-1',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ title: 'Updated Title' }),
      })
    );
  });

  it('deletes memory via DELETE /api/memories/:id', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    });
    globalThis.fetch = mockFetch;

    await (apiClient as any).deleteMemory('mem-1');

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/memories/mem-1',
      expect.objectContaining({
        method: 'DELETE',
      })
    );
  });

  it('normalizes footprint stats whether backend uses countriesCount or countriesVisitedCount', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        totalMemories: 2,
        totalTrips: 1,
        countriesCount: 1,
        distinctCountries: ['India'],
        totalDistanceKm: 99.0,
        totalDistanceMiles: 61.52,
      }),
    });
    globalThis.fetch = mockFetch;

    const stats = await apiClient.getFootprintStats();

    expect(stats.countriesVisitedCount).toBe(1);
    expect(stats.countries).toEqual(['India']);
    expect(stats.totalMemories).toBe(2);
    expect(stats.totalTrips).toBe(1);
    expect(stats.totalDistanceKm).toBe(99.0);
  });
});
