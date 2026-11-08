import React, { useState } from 'react';
import { Globe, Milestone, MapPin, Compass } from 'lucide-react';
import { FootprintStats } from '../../types';

export interface FootprintHUDProps {
  stats: FootprintStats | null;
  loading?: boolean;
  unit?: 'km' | 'mi';
  onToggleUnit?: () => void;
}

export const FootprintHUD: React.FC<FootprintHUDProps> = ({
  stats,
  loading = false,
  unit,
  onToggleUnit,
}) => {
  const [internalShowMiles, setInternalShowMiles] = useState(false);
  const showMiles = unit !== undefined ? unit === 'mi' : internalShowMiles;

  const handleToggle = () => {
    if (onToggleUnit) {
      onToggleUnit();
    } else {
      setInternalShowMiles((prev) => !prev);
    }
  };

  if (loading && !stats) {
    return (
      <div
        data-testid="footprint-hud-loading"
        className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 shadow-xl backdrop-blur-md"
      >
        <div className="flex items-center gap-6">
          <div className="h-9 w-20 rounded bg-slate-800" />
          <div className="h-9 w-24 rounded bg-slate-800" />
          <div className="h-9 w-20 rounded bg-slate-800" />
        </div>
      </div>
    );
  }

  const countriesCount =
    stats?.countriesVisitedCount ??
    (stats as any)?.countriesCount ??
    (Array.isArray(stats?.countries) ? stats.countries.length : 0);
  const distance = showMiles
    ? `${(stats?.totalDistanceMiles ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} mi`
    : `${(stats?.totalDistanceKm ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} km`;
  const memoriesCount = stats?.totalMemories ?? 0;
  const tripsCount = stats?.totalTrips ?? 0;

  return (
    <div
      data-testid="footprint-hud"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/90 p-2.5 shadow-2xl backdrop-blur-md sm:gap-5 sm:px-5 sm:py-3"
    >
      {/* Countries Visited */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Globe className="h-4.5 w-4.5" />
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Countries
          </div>
          <div
            data-testid="hud-countries-count"
            className="text-base font-bold text-white sm:text-lg"
          >
            {countriesCount}
          </div>
        </div>
      </div>

      <div className="hidden h-7 w-px bg-slate-800 sm:block" />

      {/* Distance Traveled */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggle}
          title="Click to toggle km / mi"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400 transition hover:bg-sky-500/20"
        >
          <Milestone className="h-4.5 w-4.5" />
        </button>
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
            <span>Explored</span>
            <span className="text-[10px] text-sky-400 underline decoration-dotted">
              {showMiles ? '(mi)' : '(km)'}
            </span>
          </div>
          <div data-testid="hud-distance" className="text-base font-bold text-white sm:text-lg">
            {distance}
          </div>
        </div>
      </div>

      <div className="hidden h-7 w-px bg-slate-800 sm:block" />

      {/* Journeys / Trips */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
          <Compass className="h-4.5 w-4.5" />
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Journeys
          </div>
          <div data-testid="hud-trips-count" className="text-base font-bold text-white sm:text-lg">
            {tripsCount}
          </div>
        </div>
      </div>

      <div className="hidden h-7 w-px bg-slate-800 sm:block" />

      {/* Memory Pins */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <MapPin className="h-4.5 w-4.5" />
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Memories
          </div>
          <div
            data-testid="hud-memories-count"
            className="text-base font-bold text-white sm:text-lg"
          >
            {memoriesCount}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FootprintHUD;
