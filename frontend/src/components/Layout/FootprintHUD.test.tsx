import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FootprintHUD } from './FootprintHUD';
import { FootprintStats } from '../../types';

describe('FootprintHUD Component', () => {
  const mockStats: FootprintStats = {
    countriesVisitedCount: 12,
    countries: ['Japan', 'Switzerland', 'France', 'Italy'],
    totalDistanceKm: 14250.5,
    totalDistanceMiles: 8854.8,
    totalTrips: 4,
    totalMemories: 28,
  };

  it('renders loading skeleton when loading and stats are null', () => {
    render(<FootprintHUD stats={null} loading={true} />);
    expect(screen.getByTestId('footprint-hud-loading')).toBeInTheDocument();
  });

  it('renders footprint metrics correctly', () => {
    render(<FootprintHUD stats={mockStats} />);
    expect(screen.getByTestId('hud-countries-count')).toHaveTextContent('12');
    expect(screen.getByTestId('hud-distance')).toHaveTextContent('14,250.5 km');
    expect(screen.getByTestId('hud-trips-count')).toHaveTextContent('4');
    expect(screen.getByTestId('hud-memories-count')).toHaveTextContent('28');
  });

  it('toggles distance between kilometers and miles on button click', () => {
    render(<FootprintHUD stats={mockStats} />);
    const toggleButton = screen.getByTitle(/click to toggle km \/ mi/i);

    expect(screen.getByTestId('hud-distance')).toHaveTextContent('14,250.5 km');

    fireEvent.click(toggleButton);
    expect(screen.getByTestId('hud-distance')).toHaveTextContent('8,854.8 mi');

    fireEvent.click(toggleButton);
    expect(screen.getByTestId('hud-distance')).toHaveTextContent('14,250.5 km');
  });

  it('respects controlled unit prop and calls onToggleUnit when clicked', () => {
    const onToggleUnit = vi.fn();
    render(<FootprintHUD stats={mockStats} unit="mi" onToggleUnit={onToggleUnit} />);

    expect(screen.getByTestId('hud-distance')).toHaveTextContent('8,854.8 mi');

    const toggleButton = screen.getByTitle(/click to toggle km \/ mi/i);
    fireEvent.click(toggleButton);
    expect(onToggleUnit).toHaveBeenCalledTimes(1);
  });
});
