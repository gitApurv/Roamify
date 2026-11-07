import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Coordinates } from '../../types';

export interface WorldMapProps {
  onDoubleTap?: (coords: Coordinates) => void;
  className?: string;
  initialCenter?: [number, number]; // [longitude, latitude]
  initialZoom?: number;
}

export const CARTO_VOYAGER_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

const DEFAULT_CENTER: [number, number] = [13.405, 20];
const DEFAULT_ZOOM = 2;

export const WorldMap: React.FC<WorldMapProps> = ({
  onDoubleTap,
  className = '',
  initialCenter = DEFAULT_CENTER,
  initialZoom = DEFAULT_ZOOM,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);

  // Keep callback reference updated without triggering map re-initialization
  const onDoubleTapRef = useRef(onDoubleTap);
  useEffect(() => {
    onDoubleTapRef.current = onDoubleTap;
  }, [onDoubleTap]);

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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mapContainerRef}
      data-testid="world-map-container"
      className={`relative h-full w-full overflow-hidden ${className}`}
    />
  );
};

export default WorldMap;
