import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Navbar } from './Navbar';
import { Trip } from '../../types';

describe('Navbar Component', () => {
  const mockTrips: Trip[] = [
    {
      id: 'trip-1',
      userId: 'user-1',
      name: 'Japan Autumn Adventure',
      startDate: '2026-10-01',
      isPublic: true,
      memoriesCount: 5,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
    {
      id: 'trip-2',
      userId: 'user-1',
      name: 'Swiss Alps Expedition',
      startDate: '2026-11-01',
      isPublic: false,
      memoriesCount: 2,
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ];

  it('renders branding and status badge', () => {
    render(<Navbar apiStatus="Connected" />);
    expect(screen.getByText('Roamify')).toBeInTheDocument();
    expect(screen.getByTestId('backend-status-badge')).toHaveTextContent('Connected');
  });

  it('renders trip list in selector and triggers callback on change', () => {
    const onSelectTrip = vi.fn();
    render(<Navbar trips={mockTrips} onSelectTrip={onSelectTrip} />);

    expect(screen.getByText('All Journeys (2)')).toBeInTheDocument();
    expect(screen.getByText('Japan Autumn Adventure')).toBeInTheDocument();
    expect(screen.getByText('Swiss Alps Expedition')).toBeInTheDocument();

    const select = screen.getByLabelText('Select Trip');
    fireEvent.change(select, { target: { value: 'trip-1' } });
    expect(onSelectTrip).toHaveBeenCalledWith('trip-1');

    fireEvent.change(select, { target: { value: '' } });
    expect(onSelectTrip).toHaveBeenCalledWith(null);
  });

  it('triggers onNewTrip when clicking New Journey button', () => {
    const onNewTrip = vi.fn();
    render(<Navbar onNewTrip={onNewTrip} />);

    const button = screen.getByRole('button', { name: /new journey/i });
    fireEvent.click(button);
    expect(onNewTrip).toHaveBeenCalledTimes(1);
  });

  it('triggers onRelive when clicking Relive Journey button', () => {
    const onRelive = vi.fn();
    render(<Navbar onRelive={onRelive} />);

    const button = screen.getByRole('button', { name: /relive journey/i });
    fireEvent.click(button);
    expect(onRelive).toHaveBeenCalledTimes(1);
  });
});
