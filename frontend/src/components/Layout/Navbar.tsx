import React from 'react';
import { Compass, Plus, MapPin, User, ChevronDown, Play, LogIn, LogOut, Download } from 'lucide-react';
import { Trip, UserProfile } from '../../types';

export interface NavbarProps {
  trips?: Trip[];
  selectedTripId?: string | null;
  onSelectTrip?: (tripId: string | null) => void;
  onNewTrip?: () => void;
  onRelive?: () => void;
  onExportVault?: () => void;
  apiStatus?: 'Connected' | 'Offline' | 'Checking';
  userProfile?: UserProfile | null;
  user?: { email?: string; id?: string; user_metadata?: { full_name?: string } } | null;
  onOpenAuth?: () => void;
  onSignOut?: () => void;
  onOpenProfile?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  trips = [],
  selectedTripId = null,
  onSelectTrip,
  onNewTrip,
  onRelive,
  onExportVault,
  apiStatus = 'Checking',
  userProfile = null,
  user = null,
  onOpenAuth,
  onSignOut,
  onOpenProfile,
}) => {
  const displayName =
    user?.user_metadata?.full_name ||
    userProfile?.fullName ||
    (user?.email ? user.email.split('@')[0] : null);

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

        {/* Export Vault Button */}
        {onExportVault && (
          <button
            onClick={onExportVault}
            aria-label="Export Vault"
            title="Export your travel data as JSON (Zero Lock-in)"
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 shadow-sm transition hover:border-slate-600 hover:bg-slate-700 hover:text-white active:scale-95"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">Export Vault</span>
          </button>
        )}

        {/* Auth State: Log In vs User Profile + Sign Out */}
        {!user ? (
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-95"
          >
            <LogIn className="h-3.5 w-3.5 text-sky-400" />
            <span>Log In</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 pl-1">
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open profile settings"
              className="flex items-center gap-1.5 rounded-lg p-1 transition hover:bg-slate-800/80 active:scale-95"
            >
              {userProfile?.avatarUrl ? (
                <img
                  src={userProfile.avatarUrl}
                  alt={displayName || 'User Avatar'}
                  className="h-7 w-7 rounded-full border border-slate-700 object-cover"
                />
              ) : (
                <div
                  title={displayName || 'User'}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-semibold text-sky-300"
                >
                  {displayName ? (
                    displayName.charAt(0).toUpperCase()
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                </div>
              )}
              {displayName && (
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-slate-300 md:inline">
                  {displayName}
                </span>
              )}
            </button>

            <button
              onClick={onSignOut}
              aria-label="Sign Out"
              title="Sign Out"
              className="flex items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-800/60 px-2 py-1 text-xs text-slate-400 transition hover:border-rose-500/50 hover:bg-slate-800 hover:text-rose-400 active:scale-95"
            >
              <LogOut className="h-3 w-3" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
