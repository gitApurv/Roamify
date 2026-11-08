export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  displayName?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  homeCountry?: string | null;
  homeCity?: string | null;
  preferredUnit?: 'km' | 'mi' | string | null;
  preferredCurrency: string;
  createdAt: string;
  updatedAt: string;
}

export interface Trip {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  startDate: string;
  endDate?: string | null;
  coverPhotoUrl?: string | null;
  isPublic: boolean;
  memoriesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryPhoto {
  id: string;
  storagePath: string;
  publicUrl: string;
  caption?: string | null;
  displayOrder: number;
  createdAt: string;
}

export interface Memory {
  id: string;
  userId: string;
  tripId?: string | null;
  title: string;
  story?: string | null;
  latitude: number;
  longitude: number;
  locationName?: string | null;
  country?: string | null;
  transportMode?: string | null;
  visitedAt: string;
  sequenceOrder: number;
  photos: MemoryPhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface FootprintStats {
  countriesVisitedCount: number;
  countries: string[];
  totalDistanceKm: number;
  totalDistanceMiles: number;
  totalTrips: number;
  totalMemories: number;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}
