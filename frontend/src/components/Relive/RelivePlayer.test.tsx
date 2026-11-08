import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RelivePlayer } from './RelivePlayer';
import { Memory } from '../../types';

describe('RelivePlayer Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockStops: Memory[] = [
    {
      id: 'mem-1',
      userId: 'user-1',
      tripId: 'trip-1',
      title: 'Rome Colosseum',
      story: 'Walked through ancient arches at dawn.',
      latitude: 41.8902,
      longitude: 12.4922,
      locationName: 'Rome, Italy',
      visitedAt: '2025-05-01T08:00:00Z',
      sequenceOrder: 0,
      transportMode: 'FLIGHT',
      photos: [
        {
          id: 'photo-1',
          storagePath: 'u/m/rome.jpg',
          publicUrl: 'https://images.unsplash.com/photo-rome.jpg',
          displayOrder: 0,
          createdAt: '2025-05-01T08:00:00Z',
        },
      ],
      createdAt: '2025-05-01T08:00:00Z',
      updatedAt: '2025-05-01T08:00:00Z',
    },
    {
      id: 'mem-2',
      userId: 'user-1',
      tripId: 'trip-1',
      title: 'Florence Duomo',
      story: 'Climbed the 463 steps to the cupola.',
      latitude: 43.7696,
      longitude: 11.2558,
      locationName: 'Florence, Italy',
      visitedAt: '2025-05-03T14:00:00Z',
      sequenceOrder: 1,
      transportMode: 'TRAIN',
      photos: [],
      createdAt: '2025-05-03T14:00:00Z',
      updatedAt: '2025-05-03T14:00:00Z',
    },
    {
      id: 'mem-3',
      userId: 'user-1',
      tripId: 'trip-1',
      title: 'Venice Gondola',
      story: 'Gliding along the Grand Canal.',
      latitude: 45.4408,
      longitude: 12.3155,
      locationName: 'Venice, Italy',
      visitedAt: '2025-05-05T18:00:00Z',
      sequenceOrder: 2,
      transportMode: 'CAR',
      photos: [],
      createdAt: '2025-05-05T18:00:00Z',
      updatedAt: '2025-05-05T18:00:00Z',
    },
  ];

  it('advances stop index on step next button click', () => {
    const onStopChange = vi.fn();
    render(
      <RelivePlayer
        stops={mockStops}
        currentIndex={0}
        onStopChange={onStopChange}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /next stop/i }));
    expect(onStopChange).toHaveBeenCalledWith(1);
  });

  it('navigates to previous stop on previous button click', () => {
    const onStopChange = vi.fn();
    render(
      <RelivePlayer
        stops={mockStops}
        currentIndex={1}
        onStopChange={onStopChange}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /previous stop/i }));
    expect(onStopChange).toHaveBeenCalledWith(0);
  });

  it('toggles play and pause on play button click', () => {
    const onTogglePlay = vi.fn();
    render(
      <RelivePlayer
        stops={mockStops}
        currentIndex={0}
        onStopChange={vi.fn()}
        isPlaying={false}
        onTogglePlay={onTogglePlay}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /play/i }));
    expect(onTogglePlay).toHaveBeenCalledTimes(1);
  });

  it('renders "Play again" aria-label when paused on the last stop', () => {
    const onTogglePlay = vi.fn();
    render(
      <RelivePlayer
        stops={mockStops}
        currentIndex={mockStops.length - 1}
        onStopChange={vi.fn()}
        isPlaying={false}
        onTogglePlay={onTogglePlay}
        onClose={vi.fn()}
      />
    );

    const playAgainBtn = screen.getByRole('button', { name: /play again/i });
    expect(playAgainBtn).toBeInTheDocument();
    fireEvent.click(playAgainBtn);
    expect(onTogglePlay).toHaveBeenCalledTimes(1);
  });

  it('handles empty stops gracefully with guidance message', () => {
    render(
      <RelivePlayer
        stops={[]}
        currentIndex={0}
        onStopChange={vi.fn()}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/no stops in this trip yet/i)).toBeInTheDocument();
  });

  it('handles single stop gracefully', () => {
    const onStopChange = vi.fn();
    render(
      <RelivePlayer
        stops={[mockStops[0]]}
        currentIndex={0}
        onStopChange={onStopChange}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'Rome Colosseum' })).toBeInTheDocument();
    const nextBtn = screen.getByRole('button', { name: /next stop/i });
    expect(nextBtn).toBeDisabled();
  });

  it('changes playback speed multiplier', () => {
    const onSpeedChange = vi.fn();
    render(
      <RelivePlayer
        stops={mockStops}
        currentIndex={0}
        onStopChange={vi.fn()}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        onClose={vi.fn()}
        speedMultiplier={1}
        onSpeedChange={onSpeedChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /speed: 1x/i }));
    expect(onSpeedChange).toHaveBeenCalledWith(1.5);
  });

  it('renders interactive timeline scrubber slider with correct min, max, and value', () => {
    render(
      <RelivePlayer
        stops={mockStops}
        currentIndex={1}
        onStopChange={vi.fn()}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const slider = screen.getByRole('slider', { name: /timeline scrubber/i });
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '2');
    expect(slider).toHaveValue('1');
    expect(screen.getByTestId('scrubber-stop-indicator')).toHaveTextContent('Stop 2 of 3');
  });

  it('invokes onStopChange when scrubber slider is changed', () => {
    const onStopChange = vi.fn();
    render(
      <RelivePlayer
        stops={mockStops}
        currentIndex={0}
        onStopChange={onStopChange}
        isPlaying={false}
        onTogglePlay={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const slider = screen.getByRole('slider', { name: /timeline scrubber/i });
    fireEvent.change(slider, { target: { value: '2' } });
    expect(onStopChange).toHaveBeenCalledWith(2);
  });
});
