import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CaptureMemoryModal } from './CaptureMemoryModal';
import * as geocodingService from '../../services/geocodingService';
import { Trip } from '../../types';

// Mock geocoding service while keeping actual validateCoordinates
vi.mock('../../services/geocodingService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/geocodingService')>();
  return {
    ...actual,
    reverseGeocode: vi.fn(),
  };
});

const mockTrips: Trip[] = [
  {
    id: 'trip-1',
    userId: 'user-1',
    name: 'Europe Tour 2025',
    startDate: '2025-06-01',
    isPublic: true,
    memoriesCount: 2,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  },
];

describe('CaptureMemoryModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(geocodingService.reverseGeocode).mockResolvedValue({
      locationName: 'Paris, France',
      city: 'Paris',
      country: 'France',
    });
  });

  it('submits memory with coordinates and chosen association', async () => {
    const onSave = vi.fn();
    render(
      <CaptureMemoryModal
        isOpen={true}
        latitude={48.8566}
        longitude={2.3522}
        onSave={onSave}
        onClose={vi.fn()}
        trips={[]}
      />
    );

    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Eiffel Tower' } });
    fireEvent.click(screen.getByRole('button', { name: /save memory/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Eiffel Tower',
          latitude: 48.8566,
          longitude: 2.3522,
        })
      );
    });
  });

  it('auto-fills location name from reverse geocoding on mount', async () => {
    render(
      <CaptureMemoryModal
        isOpen={true}
        latitude={48.8566}
        longitude={2.3522}
        onSave={vi.fn()}
        onClose={vi.fn()}
        trips={[]}
      />
    );

    await waitFor(() => {
      expect(geocodingService.reverseGeocode).toHaveBeenCalledWith(48.8566, 2.3522);
      const locationInput = screen.getByLabelText(/location/i) as HTMLInputElement;
      expect(locationInput.value).toBe('Paris, France');
    });
  });

  it('handles reverse geocoding failure gracefully allowing manual entry', async () => {
    vi.mocked(geocodingService.reverseGeocode).mockRejectedValue(new Error('Network Timeout'));

    render(
      <CaptureMemoryModal
        isOpen={true}
        latitude={48.8566}
        longitude={2.3522}
        onSave={vi.fn()}
        onClose={vi.fn()}
        trips={[]}
      />
    );

    const locationInput = screen.getByLabelText(/location/i);

    await waitFor(() => {
      expect(geocodingService.reverseGeocode).toHaveBeenCalled();
    });

    // Should not crash and should allow manual input
    fireEvent.change(locationInput, { target: { value: 'Custom Spot' } });
    expect((locationInput as HTMLInputElement).value).toBe('Custom Spot');
  });

  it('allows attaching memory to an existing trip', async () => {
    const onSave = vi.fn();
    render(
      <CaptureMemoryModal
        isOpen={true}
        latitude={48.8566}
        longitude={2.3522}
        onSave={onSave}
        onClose={vi.fn()}
        trips={mockTrips}
      />
    );

    // Switch to trip association
    const tripRadio = screen.getByLabelText(/attach to trip/i);
    fireEvent.click(tripRadio);

    const tripSelect = screen.getByLabelText(/select trip/i);
    fireEvent.change(tripSelect, { target: { value: 'trip-1' } });

    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Louvre Museum' } });
    fireEvent.click(screen.getByRole('button', { name: /save memory/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Louvre Museum',
          tripId: 'trip-1',
        })
      );
    });
  });

  it('rejects submission with coordinate boundary violation', async () => {
    const onSave = vi.fn();
    render(
      <CaptureMemoryModal
        isOpen={true}
        latitude={95.0} // Invalid latitude > 90
        longitude={2.3522}
        onSave={onSave}
        onClose={vi.fn()}
        trips={[]}
      />
    );

    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'Invalid Spot' } });
    fireEvent.click(screen.getByRole('button', { name: /save memory/i }));

    expect(screen.getByText(/latitude must be between -90 and 90/i)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });
});
