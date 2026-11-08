import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WorldMap } from './WorldMap';
import maplibregl from 'maplibre-gl';

let mockEventHandlers: Record<string, (e: any) => void> = {};
let mockSources: Record<string, any> = {};
let mockLayers: Record<string, any> = {};

vi.mock('maplibre-gl', () => {
  let currentMarkerElement: HTMLElement | null = null;

  const mockMarkerInstance = {
    setLngLat: vi.fn().mockReturnThis(),
    addTo: vi.fn().mockImplementation((map: any) => {
      if (currentMarkerElement) {
        if (map?.getContainer && map.getContainer()) {
          map.getContainer().appendChild(currentMarkerElement);
        } else {
          document.body.appendChild(currentMarkerElement);
        }
      }
      return mockMarkerInstance;
    }),
    remove: vi.fn().mockImplementation(() => {
      if (currentMarkerElement && currentMarkerElement.parentNode) {
        currentMarkerElement.parentNode.removeChild(currentMarkerElement);
      }
    }),
  };

  const createMarker = vi.fn((options?: { element?: HTMLElement }) => {
    currentMarkerElement = options?.element ?? null;
    return mockMarkerInstance;
  });

  const mockMapInstance = {
    getContainer: vi.fn(() => document.body),
    on: vi.fn((event: string, handler: (e: any) => void) => {
      mockEventHandlers[event] = handler;
    }),
    once: vi.fn((event: string, handler: (e: any) => void) => {
      mockEventHandlers[event] = handler;
    }),
    off: vi.fn(),
    remove: vi.fn(),
    addControl: vi.fn(),
    resize: vi.fn(),
    setCenter: vi.fn(),
    setZoom: vi.fn(),
    flyTo: vi.fn(),
    isStyleLoaded: vi.fn(() => true),
    getSource: vi.fn((id: string) => mockSources[id]),
    addSource: vi.fn((id: string, source: any) => {
      mockSources[id] = {
        ...source,
        setData: vi.fn((data: any) => {
          mockSources[id].data = data;
        }),
      };
    }),
    getLayer: vi.fn((id: string) => mockLayers[id]),
    addLayer: vi.fn((layer: any) => {
      mockLayers[layer.id] = layer;
    }),
    setFilter: vi.fn((id: string, filter: any) => {
      if (mockLayers[id]) {
        mockLayers[id].filter = filter;
      }
    }),
    removeLayer: vi.fn((id: string) => {
      delete mockLayers[id];
    }),
    removeSource: vi.fn((id: string) => {
      delete mockSources[id];
    }),
  };

  return {
    default: {
      Map: vi.fn(() => mockMapInstance),
      NavigationControl: vi.fn(),
      Marker: createMarker,
    },
    Map: vi.fn(() => mockMapInstance),
    NavigationControl: vi.fn(),
    Marker: createMarker,
  };
});

describe('WorldMap Component', () => {
  beforeEach(() => {
    mockEventHandlers = {};
    mockSources = {};
    mockLayers = {};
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

  it('invokes onDoubleTap when touch double-tap occurs', () => {
    const onDoubleTap = vi.fn();
    render(<WorldMap onDoubleTap={onDoubleTap} />);

    expect(mockEventHandlers['touchend']).toBeDefined();

    const mockEvent = {
      lngLat: {
        lat: 48.8566,
        lng: 2.3522,
      },
    };

    // First tap
    mockEventHandlers['touchend'](mockEvent);
    expect(onDoubleTap).not.toHaveBeenCalled();

    // Second tap within 300ms
    mockEventHandlers['touchend'](mockEvent);
    expect(onDoubleTap).toHaveBeenCalledWith({
      latitude: 48.8566,
      longitude: 2.3522,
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

  it('renders markers and routes when memories are provided', () => {
    const memories = [
      {
        id: 'mem-1',
        userId: 'user-1',
        tripId: 'trip-1',
        title: 'Stop 1',
        latitude: 40.7128,
        longitude: -74.006,
        visitedAt: '2025-01-01T00:00:00Z',
        sequenceOrder: 0,
        photos: [],
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      },
      {
        id: 'mem-2',
        userId: 'user-1',
        tripId: 'trip-1',
        title: 'Stop 2',
        latitude: 51.5074,
        longitude: -0.1278,
        visitedAt: '2025-01-03T00:00:00Z',
        sequenceOrder: 1,
        photos: [],
        createdAt: '2025-01-03T00:00:00Z',
        updatedAt: '2025-01-03T00:00:00Z',
      },
    ];

    render(<WorldMap memories={memories} />);

    // Markers should be instantiated for both stops
    expect(maplibregl.Marker).toHaveBeenCalledTimes(2);

    // Route GeoJSON source should be added
    expect(mockSources['trip-route-source']).toBeDefined();
    expect(mockSources['trip-route-source'].data.features).toHaveLength(1);
  });

  it('animates camera with flyTo when reliveStop changes', () => {
    const stop1 = {
      id: 'mem-1',
      userId: 'user-1',
      title: 'Stop 1',
      latitude: 40.7128,
      longitude: -74.006,
      visitedAt: '2025-01-01T00:00:00Z',
      sequenceOrder: 0,
      photos: [],
      createdAt: '2025-01-01T00:00:00Z',
      updatedAt: '2025-01-01T00:00:00Z',
    };

    const stop2 = {
      id: 'mem-2',
      userId: 'user-1',
      title: 'Stop 2',
      latitude: 51.5074,
      longitude: -0.1278,
      visitedAt: '2025-01-03T00:00:00Z',
      sequenceOrder: 1,
      photos: [],
      createdAt: '2025-01-03T00:00:00Z',
      updatedAt: '2025-01-03T00:00:00Z',
    };

    render(<WorldMap reliveStop={stop1} reliveNextStop={stop2} reliveSpeedMultiplier={1.5} />);

    const mapInstance = (maplibregl.Map as any).mock.results[0].value;
    expect(mapInstance.flyTo).toHaveBeenCalledWith(
      expect.objectContaining({
        center: [-74.006, 40.7128],
        zoom: 14,
        pitch: 45,
      })
    );
  });

  it('adds visited countries GeoJSON source and fill/outline layers with matching filter', () => {
    const visitedCountries = ['Japan', 'France', 'Norway'];
    render(<WorldMap visitedCountries={visitedCountries} />);

    // Check source added
    expect(mockSources['visited-countries-source']).toBeDefined();

    // Check layers added
    expect(mockLayers['visited-countries-fill']).toBeDefined();
    expect(mockLayers['visited-countries-fill'].type).toBe('fill');
    expect(mockLayers['visited-countries-fill'].paint['fill-color']).toBeDefined();
    expect(mockLayers['visited-countries-fill'].paint['fill-opacity']).toBeGreaterThan(0);

    expect(mockLayers['visited-countries-outline']).toBeDefined();
    expect(mockLayers['visited-countries-outline'].type).toBe('line');

    // Check filter applied
    const mapInstance = (maplibregl.Map as any).mock.results[0].value;
    expect(mapInstance.setFilter).toHaveBeenCalledWith(
      'visited-countries-fill',
      expect.arrayContaining(['any'])
    );
    expect(mapInstance.setFilter).toHaveBeenCalledWith(
      'visited-countries-outline',
      expect.arrayContaining(['any'])
    );
  });

  it('updates layer filter when visited countries list is empty', () => {
    render(<WorldMap visitedCountries={[]} />);

    const mapInstance = (maplibregl.Map as any).mock.results[0].value;
    expect(mapInstance.setFilter).toHaveBeenCalledWith(
      'visited-countries-fill',
      ['==', ['literal', false], true]
    );
  });

  it('renders "Go to current location" button and flies camera to user coordinates on click', async () => {
    const mockGetCurrentPosition = vi.fn().mockImplementation((success) => {
      success({
        coords: {
          latitude: 28.6139,
          longitude: 77.209,
          accuracy: 10,
        },
      });
    });

    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { getCurrentPosition: mockGetCurrentPosition },
    });

    render(<WorldMap />);
    const locateBtn = screen.getByRole('button', { name: /go to current location/i });
    expect(locateBtn).toBeInTheDocument();

    fireEvent.click(locateBtn);
    expect(mockGetCurrentPosition).toHaveBeenCalled();

    const mapInstance = (maplibregl.Map as any).mock.results[0].value;
    expect(mapInstance.flyTo).toHaveBeenCalledWith(
      expect.objectContaining({
        center: [77.209, 28.6139],
        zoom: 15,
      })
    );
  });

  it('displays user-friendly notification when geolocation is denied or fails', async () => {
    const mockGetCurrentPosition = vi.fn().mockImplementation((_success, error) => {
      error({ code: 1, message: 'User denied Geolocation' });
    });

    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { getCurrentPosition: mockGetCurrentPosition },
    });

    render(<WorldMap />);
    const locateBtn = screen.getByRole('button', { name: /go to current location/i });
    fireEvent.click(locateBtn);

    expect(await screen.findByText(/location access denied/i)).toBeInTheDocument();
  });

  it('places interactive radar beacon that triggers onDoubleTap when clicked', async () => {
    const onDoubleTap = vi.fn();
    const mockGetCurrentPosition = vi.fn().mockImplementation((success) => {
      success({
        coords: {
          latitude: 25.3752,
          longitude: 81.324,
          accuracy: 5,
        },
      });
    });

    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { getCurrentPosition: mockGetCurrentPosition },
    });

    render(<WorldMap onDoubleTap={onDoubleTap} />);
    const locateBtn = screen.getByRole('button', { name: /go to current location/i });
    fireEvent.click(locateBtn);

    const beacon = await screen.findByTestId('radar-beacon');
    expect(beacon).toBeInTheDocument();

    fireEvent.click(beacon);
    expect(onDoubleTap).toHaveBeenCalledWith({
      latitude: 25.3752,
      longitude: 81.324,
    });
  });
});
