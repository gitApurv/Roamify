export type TransportMode = 'FLIGHT' | 'TRAIN' | 'CAR' | 'BOAT' | 'HIKE' | 'WALK' | 'OTHER';

export interface Trip {
  id: string;
  userId: string;
  title: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  coverImageUrl?: string;
  createdAt: string;
}

export interface MemoryPhoto {
  id: string;
  memoryId: string;
  storagePath: string;
  publicUrl: string;
  caption?: string;
  createdAt: string;
}

export interface Memory {
  id: string;
  userId: string;
  tripId?: string | null;
  title: string;
  story?: string;
  visitedAt: string;
  latitude: number;
  longitude: number;
  locationName?: string;
  country?: string;
  transportMode?: TransportMode;
  sequenceOrder?: number;
  photos?: MemoryPhoto[];
  createdAt: string;
}

export interface FootprintStats {
  countriesCount: number;
  distinctCountries: string[];
  totalMemories: number;
  totalDistanceKm: number;
}
