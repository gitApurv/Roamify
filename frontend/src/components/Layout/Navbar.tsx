import React from 'react';
import { Compass, Plus, MapPin, User, ChevronDown, Play } from 'lucide-react';
import { Trip, UserProfile } from '../../types';

export interface NavbarProps {
  trips?: Trip[];
  selectedTripId?: string | null;
  onSelectTrip?: (tripId: string | null) => void;
  onNewTrip?: () => void;
  onRelive?: () => void;
  apiStatus?: 'Connected' | 'Offline' | 'Checking';
  userProfile?: UserProfile | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  trips = [],
  selectedTripId = null,
  onSelectTrip,
  onNewTrip,
  onRelive,
  apiStatus = 'Checking',
  userProfile = null,
}) => {
  return (
    <header className="z-20 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 backdrop-blur-md sm:px-6">
      {/* Brand & Identity */}
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/40 bg-sky-500/20 text-sky-400 shadow-sm">
          <Compass className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-gradient-to-r from-sky-400 via-indigo-300 to-indigo-400 bg-clip-text text-lg font-bold tracking-tight text-transparent">
            Roamify
          </span>
          <span className="hidden rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-xs text-slate-400 sm:inline-block">
            Vault
          </span>
        </div>

        {/* Trip Switcher Dropdown */}
        <div className="relative ml-4">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs text-slate-200 transition hover:border-slate-600">
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
            <select
              aria-label="Select Trip"
              value={selectedTripId ?? ''}
              onChange={(e) => onSelectTrip?.(e.target.value === '' ? null : e.target.value)}
              className="cursor-pointer bg-transparent pr-4 text-xs font-medium text-slate-200 outline-none"
            >
              <option value="" className="bg-slate-900 text-slate-200">
                All Journeys ({trips.length})
              </option>
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id} className="bg-slate-900 text-slate-200">
                  {trip.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none -ml-4 h-3 w-3 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Right Actions & User Area */}
      <div className="flex items-center gap-3">
        {/* Backend Status Badge */}
        <div
          data-testid="backend-status-badge"
          className="flex items-center gap-1.5 rounded-full border border-slate-700/70 bg-slate-800/60 px-2.5 py-1 text-xs text-slate-300"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              apiStatus === 'Connected'
                ? 'animate-pulse bg-emerald-400'
                : apiStatus === 'Offline'
                  ? 'bg-rose-400'
                  : 'bg-amber-400'
            }`}
          />
          <span className="hidden sm:inline">API:</span>
          <span>{apiStatus}</span>
        </div>

        {/* Relive Journey Button */}
        {onRelive && (
          <button
            onClick={onRelive}
            aria-label="Relive Journey"
            className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-gradient-to-r from-sky-500/20 to-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-sky-300 shadow-sm transition hover:border-sky-400 hover:text-white active:scale-95"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span className="hidden sm:inline">Relive Journey</span>
          </button>
        )}

        {/* New Trip Button */}
        <button
          onClick={onNewTrip}
          className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-sky-500 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Journey</span>
        </button>

        {/* User Profile / Avatar */}
        <div className="flex items-center pl-1">
          {userProfile?.avatarUrl ? (
            <img
              src={userProfile.avatarUrl}
              alt={userProfile.fullName || 'User Avatar'}
              className="h-8 w-8 rounded-full border border-slate-700 object-cover"
            />
          ) : (
            <div
              title={userProfile?.fullName || 'User'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300"
            >
              <User className="h-4 w-4" />
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
