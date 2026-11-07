import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Coordinates, Memory } from '../../types';
import { syncMarkers } from './Markers';
import { generateTripRouteFeatureCollection } from '../../services/routeService';

export interface WorldMapProps {
  onDoubleTap?: (coords: Coordinates) => void;
  memories?: Memory[];
  onSelectMemory?: (memory: Memory) => void;
  className?: string;
  initialCenter?: [number, number]; // [longitude, latitude]
  initialZoom?: number;
  reliveStop?: Memory | null;
  reliveNextStop?: Memory | null;
  reliveSpeedMultiplier?: number;
}

export function calculateBearing(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number
): number {
  const startLatRad = (startLat * Math.PI) / 180;
  const startLngRad = (startLng * Math.PI) / 180;
  const endLatRad = (endLat * Math.PI) / 180;
  const endLngRad = (endLng * Math.PI) / 180;
  const dLng = endLngRad - startLngRad;
  const y = Math.sin(dLng) * Math.cos(endLatRad);
  const x =
    Math.cos(startLatRad) * Math.sin(endLatRad) -
    Math.sin(startLatRad) * Math.cos(endLatRad) * Math.cos(dLng);
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return (bearing + 360) % 360;
}

export const CARTO_VOYAGER_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

const DEFAULT_CENTER: [number, number] = [13.405, 20];
const DEFAULT_ZOOM = 2;

export const WorldMap: React.FC<WorldMapProps> = ({
  onDoubleTap,
  memories = [],
  onSelectMemory,
  className = '',
  initialCenter = DEFAULT_CENTER,
  initialZoom = DEFAULT_ZOOM,
  reliveStop,
  reliveNextStop,
  reliveSpeedMultiplier = 1,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Keep callback reference updated without triggering map re-initialization
  const onDoubleTapRef = useRef(onDoubleTap);
  useEffect(() => {
    onDoubleTapRef.current = onDoubleTap;
  }, [onDoubleTap]);

  // Keep onSelectMemory reference updated
  const onSelectMemoryRef = useRef(onSelectMemory);
  useEffect(() => {
    onSelectMemoryRef.current = onSelectMemory;
  }, [onSelectMemory]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: CARTO_VOYAGER_STYLE,
      center: initialCenter,
      zoom: initialZoom,
      doubleClickZoom: false, // Disabled so double-click drops a pin instead of abrupt zooming
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    const handleReady = () => {
      setMapReady(true);
    };

    if (typeof map.isStyleLoaded === 'function' && map.isStyleLoaded()) {
      handleReady();
    } else {
      map.once('load', handleReady);
    }

    map.on('dblclick', (e) => {
      const coords = e.lngLat.wrap ? e.lngLat.wrap() : e.lngLat;
      onDoubleTapRef.current?.({
        latitude: Number(coords.lat.toFixed(6)),
        longitude: Number(coords.lng.toFixed(6)),
      });
    });

    let lastTouchTime = 0;
    const TOUCH_DOUBLE_TAP_DELAY_MS = 300;

    map.on('touchend', (e) => {
      const now = Date.now();
      if (now - lastTouchTime < TOUCH_DOUBLE_TAP_DELAY_MS) {
        const coords = e.lngLat.wrap ? e.lngLat.wrap() : e.lngLat;
        onDoubleTapRef.current?.({
          latitude: Number(coords.lat.toFixed(6)),
          longitude: Number(coords.lng.toFixed(6)),
        });
        lastTouchTime = 0;
      } else {
        lastTouchTime = now;
      }
    });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        map.resize();
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    mapInstanceRef.current = map;

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      map.remove();
      mapInstanceRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Markers and Route Polyline Layer when map is ready or memories change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    // 1. Sync custom marker pins
    const cleanupMarkers = syncMarkers(map, memories, (mem) => {
      onSelectMemoryRef.current?.(mem);
    });

    // 2. Sync Great-Circle Route Polyline
    const routeGeoJson = generateTripRouteFeatureCollection(memories);
    const existingSource = map.getSource('trip-route-source') as
      maplibregl.GeoJSONSource | undefined;

    if (existingSource) {
      existingSource.setData(routeGeoJson);
    } else {
      map.addSource('trip-route-source', {
        type: 'geojson',
        data: routeGeoJson,
      });

      if (!map.getLayer('trip-route-casing')) {
        map.addLayer({
          id: 'trip-route-casing',
          type: 'line',
          source: 'trip-route-source',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#0284c7',
            'line-width': 4,
            'line-opacity': 0.6,
          },
        });
      }

      if (!map.getLayer('trip-route-dashed')) {
        map.addLayer({
          id: 'trip-route-dashed',
          type: 'line',
          source: 'trip-route-source',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#ffffff',
            'line-width': 2,
            'line-dasharray': [2, 3],
            'line-opacity': 0.9,
          },
        });
      }
    }

    return () => {
      cleanupMarkers();
    };
  }, [mapReady, memories]);

  // Relive Mode Cinematic Camera Animation
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !reliveStop) return;

    let bearing = 0;
    if (reliveNextStop) {
      bearing = calculateBearing(
        reliveStop.latitude,
        reliveStop.longitude,
        reliveNextStop.latitude,
        reliveNextStop.longitude
      );
    }

    const duration = 2500 / (reliveSpeedMultiplier || 1);

    map.flyTo({
      center: [reliveStop.longitude, reliveStop.latitude],
      zoom: 14,
      pitch: 45,
      bearing: Math.round(bearing),
      duration,
      essential: true,
    });
  }, [reliveStop, reliveNextStop, reliveSpeedMultiplier]);

  return (
    <div
      ref={mapContainerRef}
      data-testid="world-map-container"
      className={`relative h-full w-full overflow-hidden ${className}`}
    />
  );
};

export default WorldMap;
