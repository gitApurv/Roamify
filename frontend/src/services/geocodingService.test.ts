import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { reverseGeocode, validateCoordinates } from './geocodingService';

describe('geocodingService', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('validates coordinate boundaries correctly', () => {
    expect(() => validateCoordinates(48.8566, 2.3522)).not.toThrow();
    expect(() => validateCoordinates(90, 180)).not.toThrow();
    expect(() => validateCoordinates(-90, -180)).not.toThrow();

    expect(() => validateCoordinates(90.1, 0)).toThrow('Latitude must be between -90 and 90');
    expect(() => validateCoordinates(-90.1, 0)).toThrow('Latitude must be between -90 and 90');
    expect(() => validateCoordinates(0, 180.1)).toThrow('Longitude must be between -180 and 180');
    expect(() => validateCoordinates(0, -180.1)).toThrow('Longitude must be between -180 and 180');
  });

  it('successfully fetches and extracts location data from Nominatim', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        display_name:
          'Eiffel Tower, 5, Avenue Anatole France, Gros-Caillou, Paris 7e Arrondissement, Paris, Île-de-France, 75007, France',
        address: {
          tourism: 'Eiffel Tower',
          city: 'Paris',
          country: 'France',
          country_code: 'fr',
        },
      }),
    } as unknown as Response);

    const result = await reverseGeocode(48.8584, 2.2945);

    expect(result.city).toBe('Paris');
    expect(result.country).toBe('France');
    expect(result.locationName).toContain('Paris');
    expect(result.locationName).toContain('France');
  });

  it('falls back to town/village/county when city is absent', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        display_name: 'Somewhere, Zermatt, Valais, Switzerland',
        address: {
          town: 'Zermatt',
          country: 'Switzerland',
        },
      }),
    } as unknown as Response);

    const result = await reverseGeocode(45.9765, 7.7491);

    expect(result.city).toBe('Zermatt');
    expect(result.country).toBe('Switzerland');
    expect(result.locationName).toBe('Zermatt, Switzerland');
  });

  it('throws descriptive error on HTTP failure', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
    } as unknown as Response);

    await expect(reverseGeocode(48.8584, 2.2945)).rejects.toThrow(
      'Geocoding service unavailable (status 503)'
    );
  });
});
