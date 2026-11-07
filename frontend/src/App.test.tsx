import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';
import apiClient from './services/apiClient';

vi.mock('maplibre-gl', () => {
  const mockMapInstance = {
    on: vi.fn(),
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
});
