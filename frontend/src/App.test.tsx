import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import App from './App';
import apiClient from './services/apiClient';

vi.mock('maplibre-gl', () => {
  let currentContainer: HTMLElement | null = null;

  const mockMapInstance = {
    on: vi.fn((event: string, handler: (e?: any) => void) => {
      if (event === 'load') handler({});
    }),
    once: vi.fn((event: string, handler: (e?: any) => void) => {
      if (event === 'load') handler({});
    }),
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

  const createMarker = (options?: { element?: HTMLElement }) => {
    const instance = {
      setLngLat: vi.fn().mockReturnThis(),
      addTo: vi.fn(() => {
        if (options?.element && currentContainer) {
          currentContainer.appendChild(options.element);
        }
        return instance;
      }),
      remove: vi.fn(() => {
        if (options?.element?.parentNode) {
          options.element.parentNode.removeChild(options.element);
        }
      }),
    };
    return instance;
  };

  const MapConstructor = vi.fn((opts?: { container: HTMLElement }) => {
    if (opts?.container) {
      currentContainer = opts.container;
    }
    return mockMapInstance;
  });

  return {
    default: {
      Map: MapConstructor,
      NavigationControl: vi.fn(),
      Marker: vi.fn(createMarker),
    },
    Map: MapConstructor,
    NavigationControl: vi.fn(),
    Marker: vi.fn(createMarker),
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
    expect(screen.getByRole('heading', { name: 'Florence Duomo' })).toBeInTheDocument();
    expect(screen.getByText(/climbed the dome at sunset/i)).toBeInTheDocument();

    // Click next stop in RelivePlayer
    const nextBtn = screen.getByRole('button', { name: /next stop/i });
    fireEvent.click(nextBtn);

    // Should now display StoryCard for Stop 2 (Venice Canals)
    expect(screen.getByRole('heading', { name: 'Venice Canals' })).toBeInTheDocument();
    expect(screen.getByText(/gondola ride through silent waterways/i)).toBeInTheDocument();

    // Pause playback at final stop
    const pauseBtn = screen.getByRole('button', { name: /pause/i });
    expect(pauseBtn).toBeInTheDocument();
    fireEvent.click(pauseBtn);

    // Now on last stop and paused. Click Play again
    const playAgainBtn = screen.getByRole('button', { name: /play again/i });
    expect(playAgainBtn).toBeInTheDocument();
    fireEvent.click(playAgainBtn);

    // Should rewind back to Stop 1 (Florence Duomo)
    expect(screen.getByRole('heading', { name: 'Florence Duomo' })).toBeInTheDocument();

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

  it('deletes selected memory and updates state', async () => {
    vi.spyOn(apiClient, 'getHealth').mockResolvedValue({ status: 'UP' });
    vi.spyOn(apiClient, 'getTrips').mockResolvedValue([]);
    const deleteMemorySpy = vi.spyOn(apiClient, 'deleteMemory').mockResolvedValue(undefined);
    vi.spyOn(apiClient, 'getFootprintStats').mockResolvedValue({
      countriesVisitedCount: 1,
      countries: ['Japan'],
      totalDistanceKm: 100,
      totalDistanceMiles: 62.1,
      totalTrips: 1,
      totalMemories: 1,
    });
    vi.spyOn(apiClient, 'getProfile').mockResolvedValue({
      id: 'u-1',
      email: 'alex@example.com',
      fullName: 'Alex',
      preferredCurrency: 'USD',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    const mockMemory = {
      id: 'mem-delete-1',
      userId: 'u-1',
      title: 'Tokyo Skytree Visit',
      story: 'Panoramic view over Tokyo metropolis.',
      latitude: 35.7101,
      longitude: 139.8107,
      locationName: 'Tokyo, Japan',
      country: 'Japan',
      visitedAt: '2026-06-01T12:00:00Z',
      sequenceOrder: 1,
      photos: [],
      createdAt: '2026-06-01T12:00:00Z',
      updatedAt: '2026-06-01T12:00:00Z',
    };

    vi.spyOn(apiClient, 'getMemories').mockResolvedValue([mockMemory]);

    const { fireEvent } = await import('@testing-library/react');
    render(<App />);

    // Trigger select memory via WorldMap mock or wait for load
    await waitFor(() => {
      expect(screen.getByTestId('world-map-container')).toBeInTheDocument();
    });

    // Directly click the map marker button to select the memory
    const markerBtn = await screen.findByRole('button', {
      name: /select memory tokyo skytree visit/i,
    });
    fireEvent.click(markerBtn);

    // The MemoryInspectionCard should be visible
    expect(screen.getByText('Tokyo Skytree Visit')).toBeInTheDocument();

    // Click Delete memory
    const deleteBtn = screen.getByRole('button', { name: /delete memory/i });
    fireEvent.click(deleteBtn);

    // Click Confirm Delete
    const confirmBtn = screen.getByRole('button', { name: /confirm delete/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(deleteMemorySpy).toHaveBeenCalledWith('mem-delete-1');
      expect(screen.queryByText('Tokyo Skytree Visit')).not.toBeInTheDocument();
    });
  });

  it('opens ProfileSettingsModal on user avatar click and updates profile', async () => {
    vi.spyOn(apiClient, 'getHealth').mockResolvedValue({ status: 'UP' });
    vi.spyOn(apiClient, 'getTrips').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getMemories').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getFootprintStats').mockResolvedValue({
      countriesVisitedCount: 0,
      countries: [],
      totalDistanceKm: 1000,
      totalDistanceMiles: 621.4,
      totalTrips: 0,
      totalMemories: 0,
    });
    vi.spyOn(apiClient, 'getProfile').mockResolvedValue({
      id: 'u-1',
      email: 'alex@example.com',
      fullName: 'Alex Traveler',
      preferredCurrency: 'USD',
      preferredUnit: 'km',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    const updateProfileSpy = vi.spyOn(apiClient, 'updateProfile').mockResolvedValue({
      id: 'u-1',
      email: 'alex@example.com',
      fullName: 'Alex Explorer',
      preferredCurrency: 'USD',
      preferredUnit: 'mi',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    const { supabase } = await import('./services/supabaseClient');
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockImplementation((callback: any) => {
      callback('SIGNED_IN', {
        user: {
          id: 'u-1',
          email: 'alex@example.com',
          user_metadata: { full_name: 'Alex Traveler' },
        },
        access_token: 'fake-jwt',
      });
      return { data: { subscription: { unsubscribe: vi.fn() } } } as any;
    });

    const { fireEvent } = await import('@testing-library/react');
    render(<App />);

    const profileBtn = await screen.findByRole('button', { name: /open profile settings/i });
    fireEvent.click(profileBtn);

    expect(screen.getByRole('heading', { name: /profile settings/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/display name/i), {
      target: { value: 'Alex Explorer' },
    });
    fireEvent.change(screen.getByLabelText(/distance unit/i), {
      target: { value: 'mi' },
    });

    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => {
      expect(updateProfileSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: 'Alex Explorer',
          preferredUnit: 'mi',
        })
      );
      expect(screen.queryByRole('heading', { name: /profile settings/i })).not.toBeInTheDocument();
    });
  });

  it('triggers exportVaultData when Export Vault button is clicked in Navbar', async () => {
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

    const exportService = await import('./services/exportService');
    const exportSpy = vi.spyOn(exportService, 'exportVaultData').mockReturnValue({
      version: '1.0',
      generator: 'Roamify Travel Vault',
      exportedAt: '2026-11-08T12:00:00Z',
      user: null,
      trips: [],
      memories: [],
      stats: null,
    });

    const { fireEvent } = await import('@testing-library/react');
    render(<App />);

    const exportBtn = await screen.findByRole('button', { name: /export vault/i });
    expect(exportBtn).toBeInTheDocument();
    fireEvent.click(exportBtn);

    expect(exportSpy).toHaveBeenCalledTimes(1);
    expect(exportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        trips: [],
        memories: [],
      })
    );
  });

  it('executes full end-to-end lifecycle: auth -> trip creation -> memory inspection & edit -> relive scrubber -> vault export', async () => {
    // 1. Initial Mocks
    vi.spyOn(apiClient, 'getHealth').mockResolvedValue({ status: 'UP' });
    vi.spyOn(apiClient, 'getTrips').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getMemories').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getFootprintStats').mockResolvedValue({
      countriesVisitedCount: 1,
      countries: ['Japan'],
      totalDistanceKm: 500,
      totalDistanceMiles: 310,
      totalTrips: 1,
      totalMemories: 2,
    });
    vi.spyOn(apiClient, 'getProfile').mockResolvedValue({
      id: 'usr-e2e',
      email: 'traveler@roamify.app',
      fullName: 'Atlas Roamer',
      preferredCurrency: 'USD',
      preferredUnit: 'km',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    const createTripSpy = vi.spyOn(apiClient, 'createTrip').mockResolvedValue({
      id: 'trip-e2e-1',
      userId: 'usr-e2e',
      name: 'Japan Autumn Odyssey',
      startDate: '2026-10-01',
      isPublic: true,
      memoriesCount: 0,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    });

    const updateMemorySpy = vi.spyOn(apiClient, 'updateMemory').mockResolvedValue({
      id: 'mem-e2e-1',
      userId: 'usr-e2e',
      tripId: 'trip-e2e-1',
      title: 'Tokyo Skytree Sunset Panorama',
      story: 'Spectacular 360 degree panoramic view of Tokyo at twilight.',
      latitude: 35.71,
      longitude: 139.8107,
      locationName: 'Tokyo, Japan',
      country: 'Japan',
      transportMode: 'METRO',
      visitedAt: '2026-10-02T17:00:00Z',
      sequenceOrder: 1,
      photos: [],
      createdAt: '2026-10-02T17:00:00Z',
      updatedAt: '2026-10-02T17:30:00Z',
    });

    const deleteMemorySpy = vi.spyOn(apiClient, 'deleteMemory').mockResolvedValue(undefined);

    const exportService = await import('./services/exportService');
    const exportSpy = vi.spyOn(exportService, 'exportVaultData').mockReturnValue({
      version: '1.0',
      generator: 'Roamify Travel Vault',
      exportedAt: '2026-11-08T12:00:00Z',
      user: null,
      trips: [],
      memories: [],
      stats: null,
    });

    // 2. Auth Session Trigger
    const { supabase } = await import('./services/supabaseClient');
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockImplementation((callback: any) => {
      callback('SIGNED_IN', {
        user: {
          id: 'usr-e2e',
          email: 'traveler@roamify.app',
          user_metadata: { full_name: 'Atlas Roamer' },
        },
        access_token: 'valid-jwt-token',
      });
      return { data: { subscription: { unsubscribe: vi.fn() } } } as any;
    });

    const { fireEvent } = await import('@testing-library/react');
    render(<App />);

    // 3. Verify authenticated user header displays
    expect(await screen.findByText('Atlas Roamer')).toBeInTheDocument();

    // 4. Open New Journey Modal and Create Trip
    const newJourneyBtn = screen.getByRole('button', { name: /new journey/i });
    fireEvent.click(newJourneyBtn);

    expect(screen.getByRole('heading', { name: /create new journey/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/journey name/i), {
      target: { value: 'Japan Autumn Odyssey' },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: '2026-10-01' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create journey/i }));

    await waitFor(() => {
      expect(createTripSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Japan Autumn Odyssey',
          startDate: '2026-10-01',
        })
      );
    });

    // 5. Test Memory Selection & Inspection Card
    const sampleMemory = {
      id: 'mem-e2e-1',
      userId: 'usr-e2e',
      tripId: 'trip-e2e-1',
      title: 'Tokyo Skytree Visit',
      story: 'Spectacular view of Tokyo.',
      latitude: 35.71,
      longitude: 139.8107,
      locationName: 'Tokyo, Japan',
      country: 'Japan',
      transportMode: 'METRO',
      visitedAt: '2026-10-02T17:00:00Z',
      sequenceOrder: 1,
      photos: [],
      createdAt: '2026-10-02T17:00:00Z',
      updatedAt: '2026-10-02T17:00:00Z',
    };

    // Render inspection card by simulating marker selection
    vi.spyOn(apiClient, 'getMemories').mockResolvedValue([sampleMemory]);
    const tripSelect = screen.getByLabelText('Select Trip');
    fireEvent.change(tripSelect, { target: { value: 'trip-e2e-1' } });

    // Marker element rendered into DOM
    const markerBtn = await screen.findByRole('button', {
      name: /select memory tokyo skytree visit/i,
    });
    fireEvent.click(markerBtn);

    // Inspection card opens
    expect(await screen.findByRole('heading', { name: 'Tokyo Skytree Visit' })).toBeInTheDocument();

    // 6. Edit Memory from Inspection Card
    const editBtn = screen.getByRole('button', { name: /edit memory/i });
    fireEvent.click(editBtn);

    expect(screen.getByRole('heading', { name: /edit memory/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: 'Tokyo Skytree Sunset Panorama' },
    });

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(updateMemorySpy).toHaveBeenCalledWith(
        'mem-e2e-1',
        expect.objectContaining({
          title: 'Tokyo Skytree Sunset Panorama',
        })
      );
    });

    // 7. Delete Memory from Inspection Card
    // Re-select marker
    fireEvent.click(markerBtn);
    const deleteBtn = await screen.findByRole('button', { name: /delete memory/i });
    fireEvent.click(deleteBtn);

    const confirmDeleteBtn = await screen.findByRole('button', { name: /confirm delete/i });
    fireEvent.click(confirmDeleteBtn);

    await waitFor(() => {
      expect(deleteMemorySpy).toHaveBeenCalledWith('mem-e2e-1');
    });

    // 8. Trigger Vault Export
    const exportBtn = screen.getByRole('button', { name: /export vault/i });
    fireEvent.click(exportBtn);

    expect(exportSpy).toHaveBeenCalledTimes(1);
  });

  it('centers map on current location and opens memory capture modal when clicking radar beacon', async () => {
    vi.spyOn(apiClient, 'getHealth').mockResolvedValue({ status: 'UP' });
    vi.spyOn(apiClient, 'getTrips').mockResolvedValue([]);
    vi.spyOn(apiClient, 'getFootprintStats').mockResolvedValue({
      countriesVisitedCount: 0,
      countries: [],
      totalDistanceKm: 0,
      totalDistanceMiles: 0,
      totalTrips: 0,
      totalMemories: 0,
    });
    vi.spyOn(apiClient, 'getProfile').mockRejectedValue(new Error('Unauthenticated'));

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

    render(<App />);

    // Locate and click the Geolocation button
    const locateBtn = screen.getByRole('button', { name: /go to current location/i });
    expect(locateBtn).toBeInTheDocument();
    fireEvent.click(locateBtn);

    // Verify the radar beacon marker is placed on the map
    const beacon = await screen.findByTestId('radar-beacon');
    expect(beacon).toBeInTheDocument();

    // Clicking the radar beacon triggers memory capture at that location
    fireEvent.click(beacon);

    // Modal opens with coordinates
    expect(await screen.findByRole('heading', { name: /capture travel memory/i })).toBeInTheDocument();
    expect(screen.getByText(/pinned at 28.6139°, 77.2090°/i)).toBeInTheDocument();
  });
});
