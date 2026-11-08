import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMarkerElement, syncMarkers } from './Markers';
import { Memory } from '../../types';
import maplibregl from 'maplibre-gl';

vi.mock('maplibre-gl', () => {
  const mockMarkerInstance = {
    setLngLat: vi.fn().mockReturnThis(),
    addTo: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  };

  return {
    default: {
      Marker: vi.fn(() => mockMarkerInstance),
    },
    Marker: vi.fn(() => mockMarkerInstance),
  };
});

describe('Markers Component & Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockMemory: Memory = {
    id: 'mem-1',
    userId: 'user-1',
    title: 'Eiffel Tower Tour',
    latitude: 48.8584,
    longitude: 2.2945,
    visitedAt: '2025-06-01T12:00:00Z',
    sequenceOrder: 1,
    transportMode: 'FLIGHT',
    photos: [
      {
        id: 'photo-1',
        storagePath: 'u/m/p.jpg',
        publicUrl: 'https://example.com/p.jpg',
        displayOrder: 0,
        createdAt: '2025-06-01T12:00:00Z',
      },
    ],
    createdAt: '2025-06-01T12:00:00Z',
    updatedAt: '2025-06-01T12:00:00Z',
  };

  it('creates DOM element with sequence order and transport badge', () => {
    const onSelect = vi.fn();
    const el = createMarkerElement(mockMemory, 1, onSelect);

    expect(el).toBeInstanceOf(HTMLElement);
    expect(el.getAttribute('data-memory-id')).toBe('mem-1');
    expect(el.textContent).toContain('1'); // Sequence number
    expect(el.getAttribute('title')).toBe('Eiffel Tower Tour');

    // Click marker
    el.click();
    expect(onSelect).toHaveBeenCalledWith(mockMemory);
  });

  it('syncs markers to MapLibre map and cleans them up on removal', () => {
    const mockMap = {} as any;
    const memories = [mockMemory];
    const onSelect = vi.fn();

    const cleanup = syncMarkers(mockMap, memories, onSelect);

    expect(maplibregl.Marker).toHaveBeenCalledTimes(1);

    cleanup();
    const markerMock = (maplibregl.Marker as any).mock.results[0].value;
    expect(markerMock.remove).toHaveBeenCalledTimes(1);
  });

  it('assigns sequential 1-based stop numbers for memories in a trip even if sequenceOrder is identical or 0', () => {
    const mockMap = {} as any;
    const memories: Memory[] = [
      {
        ...mockMemory,
        id: 'mem-1',
        tripId: 'trip-1',
        sequenceOrder: 0,
        visitedAt: '2026-05-01T10:00:00Z',
      },
      {
        ...mockMemory,
        id: 'mem-2',
        tripId: 'trip-1',
        sequenceOrder: 0,
        visitedAt: '2026-05-02T10:00:00Z',
      },
    ];

    syncMarkers(mockMap, memories);

    expect(maplibregl.Marker).toHaveBeenCalledTimes(2);
    const firstCallEl = (maplibregl.Marker as any).mock.calls[0][0].element;
    const secondCallEl = (maplibregl.Marker as any).mock.calls[1][0].element;

    expect(firstCallEl.textContent).toContain('1');
    expect(secondCallEl.textContent).toContain('2');
  });
});
