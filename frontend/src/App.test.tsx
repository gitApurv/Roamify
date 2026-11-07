import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';
import apiClient from './services/apiClient';

vi.mock('maplibre-gl', () => {
  const mockMarkerInstance = {
    setLngLat: vi.fn().mockReturnThis(),
    addTo: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  };

  const mockMapInstance = {
    on: vi.fn(),
    once: vi.fn(),
    off: vi.fn(),
    remove: vi.fn(),
    addControl: vi.fn(),
    resize: vi.fn(),
    setCenter: vi.fn(),
    setZoom: vi.fn(),
    flyTo: vi.fn(),
    isStyleLoaded: vi.fn(() => true),
    getSource: vi.fn(),
    addSource: vi.fn(),
    getLayer: vi.fn(),
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    removeSource: vi.fn(),
  };

  return {
    default: {
      Map: vi.fn(() => mockMapInstance),
      NavigationControl: vi.fn(),
      Marker: vi.fn(() => mockMarkerInstance),
    },
    Map: vi.fn(() => mockMapInstance),
    NavigationControl: vi.fn(),
    Marker: vi.fn(() => mockMarkerInstance),
  };
});

describe('App Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders application shell, navbar, map container and footprint hud', async () => {
    vi.spyOn(apiClient, 'getHealth').mockResolvedValue({ status: 'UP' });
    vi.spyOn(apiClient, 'getTrips').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getFootprintStats').mockResolvedValue({
      countriesVisitedCount: 5,
      countries: ['Japan', 'France'],
      totalDistanceKm: 1200,
      totalDistanceMiles: 745.6,
      totalTrips: 2,
      totalMemories: 8,
    });
    vi.spyOn(apiClient, 'getProfile').mockResolvedValue({
      id: 'user-1',
      email: 'traveler@roamify.com',
      fullName: 'Alex Traveler',
      preferredCurrency: 'USD',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    render(<App />);

    expect(screen.getByText('Roamify')).toBeInTheDocument();
    expect(screen.getByTestId('world-map-container')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('backend-status-badge')).toHaveTextContent('Connected');
      expect(screen.getByTestId('hud-countries-count')).toHaveTextContent('5');
      expect(screen.getByTestId('hud-distance')).toHaveTextContent('1,200 km');
    });
  });

  it('triggers Relive Journey cinematic playback and steps through trip stops', async () => {
    vi.spyOn(apiClient, 'getHealth').mockResolvedValue({ status: 'UP' });
    vi.spyOn(apiClient, 'getTrips').mockResolvedValue([
      {
        id: 'trip-italy',
        userId: 'user-1',
        name: 'Italian Adventure',
        startDate: '2026-05-01',
        isPublic: true,
        memoriesCount: 2,
        createdAt: '2026-05-01T00:00:00Z',
        updatedAt: '2026-05-01T00:00:00Z',
      },
    ]);
    vi.spyOn(apiClient, 'getMemories').mockResolvedValue([
      {
        id: 'mem-1',
        userId: 'user-1',
        tripId: 'trip-italy',
        title: 'Florence Duomo',
        story: 'Climbed the dome at sunset.',
        latitude: 43.7696,
        longitude: 11.2558,
        locationName: 'Florence, Italy',
        visitedAt: '2026-05-02T16:00:00Z',
        sequenceOrder: 0,
        transportMode: 'TRAIN',
        photos: [],
        createdAt: '2026-05-02T16:00:00Z',
        updatedAt: '2026-05-02T16:00:00Z',
      },
      {
        id: 'mem-2',
        userId: 'user-1',
        tripId: 'trip-italy',
        title: 'Venice Canals',
        story: 'Gondola ride through silent waterways.',
        latitude: 45.4408,
        longitude: 12.3155,
        locationName: 'Venice, Italy',
        visitedAt: '2026-05-04T10:00:00Z',
        sequenceOrder: 1,
        transportMode: 'BOAT',
        photos: [],
        createdAt: '2026-05-04T10:00:00Z',
        updatedAt: '2026-05-04T10:00:00Z',
      },
    ]);

    const { fireEvent } = await import('@testing-library/react');
    render(<App />);

    // Click Relive Journey button in Navbar
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /relive journey/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /relive journey/i }));

    // Should display StoryCard for Stop 1 (Florence Duomo)
    expect(screen.getByText('Florence Duomo')).toBeInTheDocument();
    expect(screen.getByText(/climbed the dome at sunset/i)).toBeInTheDocument();

    // Click next stop in RelivePlayer
    const nextBtn = screen.getByRole('button', { name: /next stop/i });
    fireEvent.click(nextBtn);

    // Should now display StoryCard for Stop 2 (Venice Canals)
    expect(screen.getByText('Venice Canals')).toBeInTheDocument();
    expect(screen.getByText(/gondola ride through silent waterways/i)).toBeInTheDocument();

    // Click exit relive button
    fireEvent.click(screen.getByRole('button', { name: /exit relive/i }));

    // Relive mode should close
    expect(screen.queryByText(/gondola ride through silent waterways/i)).not.toBeInTheDocument();
  });

  it('opens CreateTripModal on New Journey button click and creates new trip', async () => {
    vi.spyOn(apiClient, 'getHealth').mockResolvedValue({ status: 'UP' });
    vi.spyOn(apiClient, 'getTrips').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getMemories').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getFootprintStats').mockResolvedValue({
      countriesVisitedCount: 0,
      countries: [],
      totalDistanceKm: 0,
      totalDistanceMiles: 0,
      totalTrips: 0,
      totalMemories: 0,
    });
    vi.spyOn(apiClient, 'getProfile').mockResolvedValue({
      id: 'u-1',
      email: 'alex@example.com',
      fullName: 'Alex',
      preferredCurrency: 'USD',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    const createTripSpy = vi.spyOn(apiClient, 'createTrip').mockResolvedValue({
      id: 'trip-new-1',
      userId: 'u-1',
      name: 'Nordic Explorer',
      startDate: '2026-08-01',
      isPublic: true,
      memoriesCount: 0,
      createdAt: '2026-08-01T00:00:00Z',
      updatedAt: '2026-08-01T00:00:00Z',
    });

    const { fireEvent } = await import('@testing-library/react');
    render(<App />);

    const newJourneyBtn = screen.getByRole('button', { name: /new journey/i });
    fireEvent.click(newJourneyBtn);

    expect(screen.getByRole('heading', { name: /create new journey/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/journey name/i), {
      target: { value: 'Nordic Explorer' },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: '2026-08-01' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^create journey$/i }));

    await waitFor(() => {
      expect(createTripSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Nordic Explorer',
          startDate: '2026-08-01',
        })
      );
      expect(
        screen.queryByRole('heading', { name: /create new journey/i })
      ).not.toBeInTheDocument();
    });
  });
});
