import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LocateFixed, Loader2 } from 'lucide-react';
import { Coordinates, Memory } from '../../types';
import { syncMarkers } from './Markers';
import { generateTripRouteFeatureCollection } from '../../services/routeService';

export interface WorldMapProps {
  onDoubleTap?: (coords: Coordinates) => void;
  memories?: Memory[];
  visitedCountries?: string[];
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
export const WORLD_COUNTRIES_GEOJSON_URL =
  'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson';

const DEFAULT_CENTER: [number, number] = [13.405, 20];
const DEFAULT_ZOOM = 2;

export const WorldMap: React.FC<WorldMapProps> = ({
  onDoubleTap,
  memories = [],
  visitedCountries = [],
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

  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);

  // Auto-dismiss geolocation error after 6 seconds
  useEffect(() => {
    if (!locationError) return;
    const timer = setTimeout(() => {
      setLocationError(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [locationError]);

  // Clean up user beacon on unmount
  useEffect(() => {
    return () => {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
    };
  }, []);

  const handleLocateCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const { latitude, longitude } = position.coords;
        const map = mapInstanceRef.current;
        if (!map) return;

        // Smooth camera swoop to user position
        map.flyTo({
          center: [longitude, latitude],
          zoom: 15,
          duration: 1800,
          essential: true,
        });

        // Clean up previous radar beacon if any
        if (userMarkerRef.current) {
          userMarkerRef.current.remove();
          userMarkerRef.current = null;
        }

        // Create interactive radar beacon
        const beaconEl = document.createElement('div');
        beaconEl.className =
          'group relative flex items-center justify-center cursor-pointer select-none';
        beaconEl.setAttribute('data-testid', 'radar-beacon');
        beaconEl.setAttribute('role', 'button');
        beaconEl.setAttribute('aria-label', 'Record memory at current location');
        beaconEl.setAttribute('title', 'Click to record memory here');
        beaconEl.innerHTML = `
          <div class="relative flex items-center justify-center">
            <span class="absolute h-10 w-10 animate-ping rounded-full bg-sky-400/40 opacity-75"></span>
            <span class="relative flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-sky-500 shadow-lg">
              <span class="h-2 w-2 rounded-full bg-white"></span>
            </span>
          </div>
        `;

        beaconEl.addEventListener('click', (e) => {
          e.stopPropagation();
          onDoubleTapRef.current?.({ latitude, longitude });
        });

        const marker = new maplibregl.Marker({ element: beaconEl, anchor: 'center' })
          .setLngLat([longitude, latitude])
          .addTo(map);

        userMarkerRef.current = marker;
      },
      (error) => {
        setIsLocating(false);
        if (error.code === 1) {
          setLocationError('Location access denied. Please enable location permissions in your browser.');
        } else if (error.code === 2) {
          setLocationError('Unable to retrieve location. Please check your network or GPS connection.');
        } else {
          setLocationError('Location request timed out. Please try again.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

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

  // Sync Visited Countries Scratch Map Polygon Highlight
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    const sourceId = 'visited-countries-source';
    const fillLayerId = 'visited-countries-fill';
    const outlineLayerId = 'visited-countries-outline';

    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: WORLD_COUNTRIES_GEOJSON_URL,
      });
    }

    if (!map.getLayer(fillLayerId)) {
      map.addLayer(
        {
          id: fillLayerId,
          type: 'fill',
          source: sourceId,
          paint: {
            'fill-color': '#0ea5e9',
            'fill-opacity': 0.25,
          },
        },
        map.getLayer('trip-route-casing') ? 'trip-route-casing' : undefined
      );
    }

    if (!map.getLayer(outlineLayerId)) {
      map.addLayer(
        {
          id: outlineLayerId,
          type: 'line',
          source: sourceId,
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#38bdf8',
            'line-width': 1.5,
            'line-opacity': 0.6,
          },
        },
        map.getLayer('trip-route-casing') ? 'trip-route-casing' : undefined
      );
    }

    // Determine normalized list of countries to highlight
    const effectiveCountries =
      visitedCountries && visitedCountries.length > 0
        ? visitedCountries
        : (Array.from(new Set(memories.map((m) => m.country).filter(Boolean))) as string[]);

    const filter: maplibregl.FilterSpecification = (
      effectiveCountries.length > 0
        ? [
            'any',
            [
              'in',
              ['downcase', ['coalesce', ['get', 'name'], ['get', 'ADMIN'], '']],
              ['literal', effectiveCountries.map((c) => c.toLowerCase())],
            ],
            [
              'in',
              ['downcase', ['coalesce', ['get', 'ISO_A2'], ['get', 'iso_a2'], '']],
              ['literal', effectiveCountries.map((c) => c.toLowerCase())],
            ],
          ]
        : ['==', ['literal', false], true]
    ) as unknown as maplibregl.FilterSpecification;

    if (map.getLayer(fillLayerId)) {
      map.setFilter(fillLayerId, filter);
    }
    if (map.getLayer(outlineLayerId)) {
      map.setFilter(outlineLayerId, filter);
    }
  }, [mapReady, visitedCountries, memories]);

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
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <div
        ref={mapContainerRef}
        data-testid="world-map-container"
        className="h-full w-full"
      />

      {/* Floating Geolocation & Quick Action (Bottom Right) */}
      <div className="pointer-events-none absolute bottom-6 right-4 z-10 flex flex-col items-end gap-2">
        {locationError && (
          <div
            role="alert"
            className="pointer-events-auto max-w-xs animate-in fade-in slide-in-from-bottom-2 rounded-xl border border-rose-500/30 bg-slate-900/95 px-3 py-2 text-xs text-rose-300 shadow-xl backdrop-blur-md"
          >
            {locationError}
          </div>
        )}

        <button
          type="button"
          onClick={handleLocateCurrentLocation}
          disabled={isLocating}
          aria-label="Go to current location"
          title="Go to current location"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-sky-400 shadow-xl backdrop-blur-md transition-all hover:border-sky-500/50 hover:bg-slate-800 hover:text-sky-300 active:scale-95 disabled:opacity-60"
        >
          {isLocating ? (
            <Loader2 className="h-5 w-5 animate-spin text-sky-400" />
          ) : (
            <LocateFixed className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
};

export default WorldMap;
