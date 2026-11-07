import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorldMap } from './WorldMap';
import maplibregl from 'maplibre-gl';

let mockEventHandlers: Record<string, (e: any) => void> = {};

vi.mock('maplibre-gl', () => {
  const mockMapInstance = {
    on: vi.fn((event: string, handler: (e: any) => void) => {
      mockEventHandlers[event] = handler;
    }),
    off: vi.fn(),
    remove: vi.fn(),
    addControl: vi.fn(),
    resize: vi.fn(),
    setCenter: vi.fn(),
    setZoom: vi.fn(),
  };

  return {
    default: {
      Map: vi.fn(() => mockMapInstance),
      NavigationControl: vi.fn(),
    },
    Map: vi.fn(() => mockMapInstance),
    NavigationControl: vi.fn(),
  };
});

describe('WorldMap Component', () => {
  beforeEach(() => {
    mockEventHandlers = {};
    vi.clearAllMocks();
  });

  it('renders MapLibre map container', () => {
    render(<WorldMap onDoubleTap={vi.fn()} />);
    expect(screen.getByTestId('world-map-container')).toBeInTheDocument();
    expect(maplibregl.Map).toHaveBeenCalledTimes(1);
  });

  it('invokes onDoubleTap when map fires dblclick event', () => {
    const onDoubleTap = vi.fn();
    render(<WorldMap onDoubleTap={onDoubleTap} />);

    expect(mockEventHandlers['dblclick']).toBeDefined();
    mockEventHandlers['dblclick']({
      lngLat: {
        lat: 35.6762,
        lng: 139.6503,
      },
    });

    expect(onDoubleTap).toHaveBeenCalledWith({
      latitude: 35.6762,
      longitude: 139.6503,
    });
  });

  it('does not re-instantiate MapLibre Map on component re-render', () => {
    const onDoubleTap = vi.fn();
    const { rerender } = render(<WorldMap onDoubleTap={onDoubleTap} />);
    expect(maplibregl.Map).toHaveBeenCalledTimes(1);

    // Re-render with new callback reference
    rerender(<WorldMap onDoubleTap={vi.fn()} />);
    expect(maplibregl.Map).toHaveBeenCalledTimes(1);
  });
});
