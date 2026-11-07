import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  X,
  Upload,
  Calendar,
  Sparkles,
  Plane,
  Train,
  Car,
  Footprints,
  Ship,
  Loader2,
} from 'lucide-react';
import { Trip } from '../../types';
import { reverseGeocode, validateCoordinates } from '../../services/geocodingService';

export interface MemoryFormData {
  title: string;
  story?: string;
  latitude: number;
  longitude: number;
  visitedAt: string;
  tripId?: string | null;
  locationName?: string;
  country?: string;
  transportMode?: string;
  photo?: File | null;
}

export interface CaptureMemoryModalProps {
  isOpen: boolean;
  latitude: number;
  longitude: number;
  onClose: () => void;
  onSave: (data: MemoryFormData) => Promise<void> | void;
  trips: Trip[];
  initialTripId?: string | null;
}

const TRANSPORT_MODES = [
  { id: 'FLIGHT', label: 'Flight', icon: Plane },
  { id: 'TRAIN', label: 'Train', icon: Train },
  { id: 'CAR', label: 'Drive', icon: Car },
  { id: 'WALK', label: 'Walk/Hike', icon: Footprints },
  { id: 'BOAT', label: 'Boat', icon: Ship },
];

function getLocalDateTimeString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export const CaptureMemoryModal: React.FC<CaptureMemoryModalProps> = ({
  isOpen,
  latitude,
  longitude,
  onClose,
  onSave,
  trips,
  initialTripId,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const [title, setTitle] = useState('');
  const [locationName, setLocationName] = useState('');
  const [country, setCountry] = useState('');
  const [visitedAt, setVisitedAt] = useState(getLocalDateTimeString());
  const [story, setStory] = useState('');
  const [isTripAttached, setIsTripAttached] = useState(Boolean(initialTripId));
  const [selectedTripId, setSelectedTripId] = useState<string>(
    initialTripId || (trips.length > 0 ? trips[0].id : '')
  );
  const [transportMode, setTransportMode] = useState<string>('WALK');

  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync dialog modal state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      }
    }
  }, [isOpen]);

  // Clean up photo preview URL on change or unmount
  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // Reverse geocode when coordinates change and modal opens
  useEffect(() => {
    if (!isOpen) return;

    setTitle('');
    setStory('');
    setVisitedAt(getLocalDateTimeString());
    setErrorMessage(null);
    setPhoto(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
    }
    setIsTripAttached(Boolean(initialTripId));
    setSelectedTripId(initialTripId || (trips.length > 0 ? trips[0].id : ''));

    try {
      validateCoordinates(latitude, longitude);
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid coordinates');
      return;
    }

    let isSubscribed = true;
    setIsGeocoding(true);

    reverseGeocode(latitude, longitude)
      .then((geo) => {
        if (!isSubscribed) return;
        setLocationName(geo.locationName || '');
        setCountry(geo.country || '');
      })
      .catch(() => {
        if (!isSubscribed) return;
        setLocationName('');
      })
      .finally(() => {
        if (isSubscribed) setIsGeocoding(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [isOpen, latitude, longitude, initialTripId, trips]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (JPEG, PNG, WebP)');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('Photo exceeds 10MB limit');
      return;
    }

    setErrorMessage(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhoto(null);
    setPhotoPreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage('Memory title cannot be blank');
      return;
    }

    try {
      validateCoordinates(latitude, longitude);
    } catch (err: any) {
      setErrorMessage(err.message);
      return;
    }

    setIsSaving(true);
    try {
      const data: MemoryFormData = {
        title: title.trim(),
        story: story.trim() || undefined,
        latitude,
        longitude,
        visitedAt: new Date(visitedAt).toISOString(),
        tripId: isTripAttached && selectedTripId ? selectedTripId : null,
        locationName: locationName.trim() || undefined,
        country: country.trim() || undefined,
        transportMode,
        photo,
      };

      await onSave(data);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save memory');
    } finally {
      setIsSaving(false);
    }
  };

  // Light dismiss fallback for backdrop clicks
  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (e.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      const isOutside =
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom;
      if (isOutside) {
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="capture-memory-title"
      onClick={handleDialogClick}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 z-50 m-auto w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop-blur-xl transition-all open:animate-in open:fade-in open:zoom-in-95 backdrop:bg-slate-950/70 backdrop:backdrop-blur-sm"
      {...({ closedby: 'any' } as any)}
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 id="capture-memory-title" className="text-base font-semibold text-white">
              Capture Travel Memory
            </h2>
            <p className="text-xs text-slate-400">
              Pinned at {latitude.toFixed(4)}°, {longitude.toFixed(4)}°
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
        {errorMessage && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMessage}
          </div>
        )}

        {/* Association: Standalone vs Trip */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Memory Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-2.5 text-xs font-medium transition-all ${
                !isTripAttached
                  ? 'border-sky-500/50 bg-sky-500/10 text-sky-300 shadow-sm'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <input
                type="radio"
                name="memoryType"
                aria-label="Standalone memory"
                checked={!isTripAttached}
                onChange={() => setIsTripAttached(false)}
                className="sr-only"
              />
              <MapPin className="h-3.5 w-3.5" />
              <span>Standalone Pin</span>
            </label>

            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-2.5 text-xs font-medium transition-all ${
                isTripAttached
                  ? 'border-sky-500/50 bg-sky-500/10 text-sky-300 shadow-sm'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <input
                type="radio"
                name="memoryType"
                aria-label="Attach to trip"
                checked={isTripAttached}
                onChange={() => setIsTripAttached(true)}
                className="sr-only"
              />
              <Sparkles className="h-3.5 w-3.5" />
              <span>Attach to Trip</span>
            </label>
          </div>

          {isTripAttached && (
            <div className="mt-2">
              <label
                htmlFor="trip-select"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Select Trip
              </label>
              <select
                id="trip-select"
                aria-label="Select trip"
                value={selectedTripId}
                onChange={(e) => setSelectedTripId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              >
                {trips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.name}
                  </option>
                ))}
                {trips.length === 0 && (
                  <option value="" disabled>
                    No trips available (will save as Standalone)
                  </option>
                )}
              </select>
            </div>
          )}
        </div>

        {/* Title */}
        <div>
          <label htmlFor="memory-title" className="mb-1 block text-xs font-medium text-slate-300">
            Memory Title <span className="text-rose-400">*</span>
          </label>
          <input
            id="memory-title"
            type="text"
            required
            placeholder="e.g. Sunrise over the caldera"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>

        {/* Location & Reverse Geocoded Name */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="memory-location"
              className="text-xs font-medium text-slate-300"
            >
              Location Name
            </label>
            {isGeocoding && (
              <span className="flex items-center gap-1 text-[11px] text-sky-400">
                <Loader2 className="h-3 w-3 animate-spin" /> Detecting address...
              </span>
            )}
          </div>
          <div className="relative">
            <input
              id="memory-location"
              type="text"
              aria-label="Location"
              placeholder="e.g. Oia, Santorini, Greece"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 pl-8 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
            />
            <MapPin className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>

        {/* Date & Transport Mode Row */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="memory-visited-at"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Visited At
            </label>
            <div className="relative">
              <input
                id="memory-visited-at"
                type="datetime-local"
                aria-label="Visited at"
                value={visitedAt}
                onChange={(e) => setVisitedAt(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 pl-8 text-xs text-slate-100 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              />
              <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Transport Mode
            </label>
            <div className="flex gap-1">
              {TRANSPORT_MODES.map((mode) => {
                const Icon = mode.icon;
                const isSelected = transportMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    title={mode.label}
                    onClick={() => setTransportMode(mode.id)}
                    className={`flex flex-1 items-center justify-center rounded-lg p-2 transition-colors ${
                      isSelected
                        ? 'bg-sky-500/20 text-sky-400 ring-1 ring-sky-500/50'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700/60 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Story Notes */}
        <div>
          <label htmlFor="memory-story" className="mb-1 block text-xs font-medium text-slate-300">
            Story / Notes
          </label>
          <textarea
            id="memory-story"
            rows={2}
            placeholder="What happened here? How did you feel?"
            value={story}
            onChange={(e) => setStory(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>

        {/* Photo Uploader */}
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Photo</label>
          {photoPreview ? (
            <div className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-800 p-2">
              <div className="flex items-center gap-3">
                <img
                  src={photoPreview}
                  alt="Selected memory upload"
                  className="h-14 w-14 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-200">{photo?.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {photo ? (photo.size / (1024 * 1024)).toFixed(2) : 0} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removePhoto}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-800/40 p-3 text-xs text-slate-400 transition-colors hover:border-slate-600 hover:bg-slate-800/70 hover:text-slate-200">
              <Upload className="h-4 w-4 text-sky-400" />
              <span>Upload photo with GPS/EXIF data</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="sr-only"
              />
            </label>
          )}
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-xl px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 transition-all hover:from-sky-400 hover:to-indigo-500 disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Memory</span>
            )}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default CaptureMemoryModal;
