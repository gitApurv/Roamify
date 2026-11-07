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
    return this.request<UserProfile>('/profile');
  }

  public async getTrips(): Promise<Trip[]> {
    return this.request<Trip[]>('/trips');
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

  public async getFootprintStats(): Promise<FootprintStats> {
    return this.request<FootprintStats>('/stats/footprint');
  }
}

export const apiClient = new ApiClient();
export default apiClient;
