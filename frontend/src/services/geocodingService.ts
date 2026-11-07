export interface GeocodingResult {
  locationName: string;
  city?: string;
  country?: string;
  rawDisplayName?: string;
}

export function validateCoordinates(latitude: number, longitude: number): void {
  if (typeof latitude !== 'number' || Number.isNaN(latitude) || latitude < -90 || latitude > 90) {
    throw new Error('Latitude must be between -90 and 90');
  }
  if (
    typeof longitude !== 'number' ||
    Number.isNaN(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error('Longitude must be between -180 and 180');
  }
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  timeoutMs = 5000
): Promise<GeocodingResult> {
  validateCoordinates(latitude, longitude);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Geocoding service unavailable (status ${response.status})`);
    }

    const data = await response.json();
    const address = data.address || {};

    const city =
      address.city ||
      address.town ||
      address.village ||
      address.hamlet ||
      address.municipality ||
      address.county ||
      address.state_district ||
      address.state ||
      '';

    const country = address.country || '';

    let locationName = '';
    if (city && country) {
      locationName = `${city}, ${country}`;
    } else if (city) {
      locationName = city;
    } else if (country) {
      locationName = country;
    } else if (data.display_name) {
      locationName = data.display_name.split(',').slice(0, 2).join(',').trim();
    } else {
      locationName = `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`;
    }

    return {
      locationName,
      city: city || undefined,
      country: country || undefined,
      rawDisplayName: data.display_name,
    };
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error('Geocoding request timed out', { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
