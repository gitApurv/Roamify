import { describe, it, expect } from 'vitest';
import {
  generateGreatCircleRoute,
  generateTripRouteFeatureCollection,
} from './routeService';
import { Memory } from '../types';

describe('routeService', () => {
  it('generates intermediate coordinates for great-circle route', () => {
    const stop1 = { latitude: 40.7128, longitude: -74.006 }; // NYC
    const stop2 = { latitude: 51.5074, longitude: -0.1278 }; // London
    const line = generateGreatCircleRoute(stop1, stop2);

    expect(line.type).toBe('Feature');
    expect(line.geometry.type).toBe('LineString');
    expect(line.geometry.coordinates.length).toBeGreaterThan(10);
  });

  it('generates multi-segment route FeatureCollection from ordered memories', () => {
    const memories: Memory[] = [
      {
        id: 'mem-1',
        userId: 'user-1',
        title: 'Rome Colosseum',
        latitude: 41.8902,
        longitude: 12.4922,
        visitedAt: '2025-05-01T10:00:00Z',
        sequenceOrder: 0,
        transportMode: 'FLIGHT',
        photos: [],
        createdAt: '2025-05-01T10:00:00Z',
        updatedAt: '2025-05-01T10:00:00Z',
      },
      {
        id: 'mem-2',
        userId: 'user-1',
        title: 'Florence Duomo',
        latitude: 43.7696,
        longitude: 11.2558,
        visitedAt: '2025-05-03T14:00:00Z',
        sequenceOrder: 1,
        transportMode: 'TRAIN',
        photos: [],
        createdAt: '2025-05-03T14:00:00Z',
        updatedAt: '2025-05-03T14:00:00Z',
      },
      {
        id: 'mem-3',
        userId: 'user-1',
        title: 'Venice Canals',
        latitude: 45.4408,
        longitude: 12.3155,
        visitedAt: '2025-05-05T09:00:00Z',
        sequenceOrder: 2,
        transportMode: 'CAR',
        photos: [],
        createdAt: '2025-05-05T09:00:00Z',
        updatedAt: '2025-05-05T09:00:00Z',
      },
    ];

    const featureCollection = generateTripRouteFeatureCollection(memories);

    expect(featureCollection.type).toBe('FeatureCollection');
    expect(featureCollection.features).toHaveLength(2);

    const segment1 = featureCollection.features[0];
    expect(segment1.properties?.fromTitle).toBe('Rome Colosseum');
    expect(segment1.properties?.toTitle).toBe('Florence Duomo');
    expect(segment1.properties?.transportMode).toBe('TRAIN');

    const segment2 = featureCollection.features[1];
    expect(segment2.properties?.fromTitle).toBe('Florence Duomo');
    expect(segment2.properties?.toTitle).toBe('Venice Canals');
    expect(segment2.properties?.transportMode).toBe('CAR');
  });

  it('returns empty FeatureCollection when fewer than 2 stops are provided', () => {
    const emptyCollection = generateTripRouteFeatureCollection([]);
    expect(emptyCollection.features).toHaveLength(0);

    const singleMemory: Memory = {
      id: 'mem-1',
      userId: 'user-1',
      title: 'Solo Spot',
      latitude: 48.8566,
      longitude: 2.3522,
      visitedAt: '2025-05-01T10:00:00Z',
      sequenceOrder: 0,
      photos: [],
      createdAt: '2025-05-01T10:00:00Z',
      updatedAt: '2025-05-01T10:00:00Z',
    };

    const singleCollection = generateTripRouteFeatureCollection([singleMemory]);
    expect(singleCollection.features).toHaveLength(0);
  });
});
