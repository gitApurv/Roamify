import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EditMemoryModal } from './EditMemoryModal';
import { Memory } from '../../types';

describe('EditMemoryModal Component', () => {
  const mockMemory: Memory = {
    id: 'mem-202',
    userId: 'usr-1',
    title: 'Gondola in Venice',
    story: 'Gliding along the canals at dusk.',
    latitude: 45.4408,
    longitude: 12.3155,
    locationName: 'Venice, Italy',
    country: 'Italy',
    visitedAt: '2026-05-10T18:00:00Z',
    sequenceOrder: 2,
    photos: [],
    createdAt: '2026-05-10T18:00:00Z',
    updatedAt: '2026-05-10T18:00:00Z',
  };

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <EditMemoryModal isOpen={false} memory={mockMemory} onClose={vi.fn()} onSave={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('pre-populates form fields with existing memory data', () => {
    render(
      <EditMemoryModal isOpen={true} memory={mockMemory} onClose={vi.fn()} onSave={vi.fn()} />
    );

    expect(screen.getByRole('heading', { name: /edit memory/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/title/i)).toHaveValue('Gondola in Venice');
    expect(screen.getByLabelText(/story & notes/i)).toHaveValue(
      'Gliding along the canals at dusk.'
    );
    expect(screen.getByLabelText(/location name/i)).toHaveValue('Venice, Italy');
  });

  it('submits updated values on save', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(<EditMemoryModal isOpen={true} memory={mockMemory} onClose={onClose} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: 'Grand Canal Sunset Gondola' },
    });
    fireEvent.change(screen.getByLabelText(/story & notes/i), {
      target: { value: 'Serenaded by local gondolier under the Rialto Bridge.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith('mem-202', {
        title: 'Grand Canal Sunset Gondola',
        story: 'Serenaded by local gondolier under the Rialto Bridge.',
        locationName: 'Venice, Italy',
        visitedAt: expect.any(String),
      });
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('displays error message if onSave fails', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Failed to update'));

    render(<EditMemoryModal isOpen={true} memory={mockMemory} onClose={vi.fn()} onSave={onSave} />);

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.getByText(/failed to update/i)).toBeInTheDocument();
    });
  });

  it('calls onClose when clicking cancel or close button', () => {
    const onClose = vi.fn();
    render(
      <EditMemoryModal isOpen={true} memory={mockMemory} onClose={onClose} onSave={vi.fn()} />
    );

    const cancelBtn = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    const closeBtn = screen.getByRole('button', { name: /close modal/i });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
