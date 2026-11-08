import React, { useState, useEffect } from 'react';
import { X, User, Globe, MapPin, Gauge, Image, AlertCircle, Loader2, FileText } from 'lucide-react';
import { UserProfile } from '../../types';
import { UpdateProfileRequest } from '../../services/apiClient';

export interface ProfileSettingsModalProps {
  isOpen: boolean;
  profile: UserProfile | null;
  onClose: () => void;
  onSave: (data: UpdateProfileRequest) => Promise<void>;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSave,
}) => {
  const [displayName, setDisplayName] = useState(profile?.fullName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [homeCountry, setHomeCountry] = useState(profile?.homeCountry || '');
  const [homeCity, setHomeCity] = useState(profile?.homeCity || '');
  const [preferredUnit, setPreferredUnit] = useState<'km' | 'mi'>(
    (profile?.preferredUnit as 'km' | 'mi') || 'km'
  );
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplayName(profile.fullName || profile.displayName || '');
      setBio(profile.bio || '');
      setHomeCountry(profile.homeCountry || '');
      setHomeCity(profile.homeCity || '');
      setPreferredUnit(((profile.preferredUnit as 'km' | 'mi') || 'km') === 'mi' ? 'mi' : 'km');
      setAvatarUrl(profile.avatarUrl || '');
      setError(null);
    }
  }, [profile]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Please provide a display name.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await onSave({
        displayName: displayName.trim(),
        fullName: displayName.trim(),
        bio: bio.trim() || undefined,
        homeCountry: homeCountry.trim() || undefined,
        homeCity: homeCity.trim() || undefined,
        preferredUnit,
        avatarUrl: avatarUrl.trim() || undefined,
      });

      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to update profile. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl backdrop-blur-xl">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400 shadow-sm">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">Profile Settings</h2>
            <p className="text-xs text-slate-400">
              Customize your traveler identity and distance unit preferences
            </p>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="mb-1 block text-xs font-medium text-slate-300">
              Display Name <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                id="profile-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex Traveler"
                className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-home-country"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Home Country
              </label>
              <div className="relative">
                <Globe className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  id="profile-home-country"
                  type="text"
                  value={homeCountry}
                  onChange={(e) => setHomeCountry(e.target.value)}
                  placeholder="e.g. Canada"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-home-city"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Home City
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  id="profile-home-city"
                  type="text"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  placeholder="e.g. Vancouver"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-unit"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Distance Unit
              </label>
              <div className="relative">
                <Gauge className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <select
                  id="profile-unit"
                  value={preferredUnit}
                  onChange={(e) => setPreferredUnit(e.target.value as 'km' | 'mi')}
                  className="w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs font-medium text-white outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                >
                  <option value="km" className="bg-slate-900 text-slate-200">
                    Kilometers (km)
                  </option>
                  <option value="mi" className="bg-slate-900 text-slate-200">
                    Miles (mi)
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-avatar-url"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Avatar URL
              </label>
              <div className="relative">
                <Image className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  id="profile-avatar-url"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="mb-1 block text-xs font-medium text-slate-300">
              Bio / Philosophy
            </label>
            <div className="relative">
              <FileText className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <textarea
                id="profile-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="A few words about your travel spirit..."
                className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-sky-500 active:scale-95 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileSettingsModal;
