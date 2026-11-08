import React, { useState, useEffect } from 'react';
import { X, Edit3, MapPin, Calendar, FileText, AlertCircle, Loader2 } from 'lucide-react';
import { Memory } from '../../types';
import { UpdateMemoryRequest } from '../../services/apiClient';

export interface EditMemoryModalProps {
  isOpen: boolean;
  memory: Memory | null;
  onClose: () => void;
  onSave: (id: string, updated: UpdateMemoryRequest) => Promise<void>;
}

export const EditMemoryModal: React.FC<EditMemoryModalProps> = ({
  isOpen,
  memory,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(memory?.title || '');
  const [story, setStory] = useState(memory?.story || '');
  const [visitedAt, setVisitedAt] = useState(() =>
    memory?.visitedAt ? new Date(memory.visitedAt).toISOString().slice(0, 10) : ''
  );
  const [locationName, setLocationName] = useState(memory?.locationName || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync state whenever memory prop changes
  useEffect(() => {
    if (memory) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTitle(memory.title);
      setStory(memory.story || '');
      setVisitedAt(new Date(memory.visitedAt).toISOString().slice(0, 10));
      setLocationName(memory.locationName || '');
      setError(null);
    }
  }, [memory]);

  if (!isOpen || !memory) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a title for this memory.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const formattedVisitedAt = visitedAt ? new Date(visitedAt).toISOString() : memory.visitedAt;

      await onSave(memory.id, {
        title: title.trim(),
        story: story.trim() || undefined,
        locationName: locationName.trim() || undefined,
        visitedAt: formattedVisitedAt,
      });

      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to update memory. Please try again.');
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
            <Edit3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">Edit Memory</h2>
            <p className="text-xs text-slate-400">
              Update details, story reflections, or location for this pin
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

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="edit-title" className="mb-1 block text-xs font-medium text-slate-300">
              Title <span className="text-rose-400">*</span>
            </label>
            <input
              id="edit-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div>
            <label
              htmlFor="edit-location-name"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Location Name
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                id="edit-location-name"
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. Rialto Bridge, Venice"
                className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-visited-at"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Date Visited <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                id="edit-visited-at"
                type="date"
                required
                value={visitedAt}
                onChange={(e) => setVisitedAt(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-story" className="mb-1 block text-xs font-medium text-slate-300">
              Story & Notes
            </label>
            <div className="relative">
              <FileText className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <textarea
                id="edit-story"
                rows={4}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Write your reflections, stories, and details..."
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
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMemoryModal;
