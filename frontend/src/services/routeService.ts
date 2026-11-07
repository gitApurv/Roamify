import { greatCircle } from '@turf/great-circle';
import type {
  Feature,
  FeatureCollection,
  LineString,
  MultiLineString,
  GeoJsonProperties,
} from 'geojson';
import { Coordinates, Memory } from '../types';

export function generateGreatCircleRoute(
  start: Coordinates,
  end: Coordinates,
  properties: GeoJsonProperties = {},
  npoints = 50
): Feature<LineString | MultiLineString> {
  const startCoord: [number, number] = [start.longitude, start.latitude];
  const endCoord: [number, number] = [end.longitude, end.latitude];

  // If coordinates are identical or extremely close, greatCircle can fail or return identical points
  if (
    Math.abs(start.latitude - end.latitude) < 0.000001 &&
    Math.abs(start.longitude - end.longitude) < 0.000001
  ) {
    return {
      type: 'Feature',
      properties,
      geometry: {
        type: 'LineString',
        coordinates: [startCoord, endCoord],
      },
    };
  }

  const feature = greatCircle(startCoord, endCoord, {
    properties,
    npoints,
  });

  return feature as Feature<LineString | MultiLineString>;
}

export function generateTripRouteFeatureCollection(
  memories: Memory[]
): FeatureCollection<LineString | MultiLineString> {
  if (!memories || memories.length < 2) {
    return {
      type: 'FeatureCollection',
      features: [],
    };
  }

  // Check if any memories specify tripId
  const hasTripIds = memories.some((m) => Boolean(m.tripId));

  // If tripIds are present, filter to memories associated with a trip
  const candidateMemories = hasTripIds ? memories.filter((m) => Boolean(m.tripId)) : memories;

  if (candidateMemories.length < 2) {
    return {
      type: 'FeatureCollection',
      features: [],
    };
  }

  // Sort by sequenceOrder asc, then visitedAt asc
  const sortedMemories = [...candidateMemories].sort((a, b) => {
    if (a.sequenceOrder !== b.sequenceOrder) {
      return a.sequenceOrder - b.sequenceOrder;
    }
    return new Date(a.visitedAt).getTime() - new Date(b.visitedAt).getTime();
  });

  const features: Feature<LineString | MultiLineString>[] = [];

  for (let i = 0; i < sortedMemories.length - 1; i++) {
    const from = sortedMemories[i];
    const to = sortedMemories[i + 1];

    // When tripIds are present, only connect stops belonging to the same trip
    if (hasTripIds && from.tripId !== to.tripId) {
      continue;
    }

    const segmentProperties: GeoJsonProperties = {
      segmentIndex: i,
      fromId: from.id,
      toId: to.id,
      fromTitle: from.title,
      toTitle: to.title,
      transportMode: to.transportMode || from.transportMode || 'WALK',
    };

    const segmentFeature = generateGreatCircleRoute(
      { latitude: from.latitude, longitude: from.longitude },
      { latitude: to.latitude, longitude: to.longitude },
      segmentProperties
    );

    features.push(segmentFeature);
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}
