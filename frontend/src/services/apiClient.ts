import { FootprintStats, Memory, Trip, UserProfile } from '../types';

export class ApiError extends Error {
  public status: number;
  public data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export interface CreateTripRequest {
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  coverImageUrl?: string;
}

export interface UpdateMemoryRequest {
  title?: string;
  story?: string;
  latitude?: number;
  longitude?: number;
  visitedAt?: string;
  tripId?: string | null;
  locationName?: string;
  country?: string;
  transportMode?: string;
  sequenceOrder?: number;
}

export interface UpdateProfileRequest {
  displayName?: string;
  fullName?: string;
  bio?: string;
  avatarUrl?: string;
  homeCountry?: string;
  homeCity?: string;
  preferredUnit?: string;
  preferredCurrency?: string;
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
  }

  public setAuthToken(token: string | null): void {
    this.token = token;
  }

  public getAuthToken(): string | null {
    return this.token;
  }

  public async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const headers = new Headers(options.headers);

    if (this.token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }

    if (options.body && !headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorBody: unknown;
      try {
        errorBody = await response.json();
      } catch {
        errorBody = await response.text();
      }
      throw new ApiError(
        `API request failed with status ${response.status}`,
        response.status,
        errorBody
      );
    }

    if (response.status === 204) {
      return undefined as unknown as T;
    }

    return response.json() as Promise<T>;
  }

  public async getHealth(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/health');
  }

  public async getProfile(): Promise<UserProfile> {
    return this.request<UserProfile>('/users/profile');
  }

  public async updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
    return this.request<UserProfile>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public async getTrips(): Promise<Trip[]> {
    const trips = await this.request<Trip[]>('/trips');
    return trips.map((t) => ({
      ...t,
      name: t.name || (t as any).title || 'Untitled Journey',
    }));
  }

  public async createTrip(data: CreateTripRequest): Promise<Trip> {
    const trip = await this.request<Trip>('/trips', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return {
      ...trip,
      name: trip.name || (trip as any).title || data.title,
    };
  }

  public async deleteTrip(id: string): Promise<void> {
    return this.request<void>(`/trips/${id}`, {
      method: 'DELETE',
    });
  }

  public async getMemories(tripId?: string): Promise<Memory[]> {
    const query = tripId ? `?tripId=${encodeURIComponent(tripId)}` : '';
    return this.request<Memory[]>(`/memories${query}`);
  }

  public async createMemory(formData: FormData): Promise<Memory> {
    return this.request<Memory>('/memories', {
      method: 'POST',
      body: formData,
    });
  }

  public async updateMemory(id: string, data: UpdateMemoryRequest): Promise<Memory> {
    return this.request<Memory>(`/memories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public async deleteMemory(id: string): Promise<void> {
    return this.request<void>(`/memories/${id}`, {
      method: 'DELETE',
    });
  }

  public async getFootprintStats(): Promise<FootprintStats> {
    const raw = await this.request<any>('/stats/footprint');
    const countryList = raw?.countries ?? raw?.distinctCountries ?? [];
    const count =
      raw?.countriesVisitedCount ?? raw?.countriesCount ?? (Array.isArray(countryList) ? countryList.length : 0);
    return {
      countriesVisitedCount: count,
      countries: countryList,
      totalDistanceKm: raw?.totalDistanceKm ?? 0,
      totalDistanceMiles: raw?.totalDistanceMiles ?? 0,
      totalTrips: raw?.totalTrips ?? 0,
      totalMemories: raw?.totalMemories ?? 0,
    };
  }
}

export const apiClient = new ApiClient();
export default apiClient;
