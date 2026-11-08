import React, { useState } from 'react';
import { MapPin, X, Calendar, Edit3, Trash2, AlertTriangle } from 'lucide-react';
import { Memory } from '../../types';

export interface MemoryInspectionCardProps {
  memory: Memory;
  onClose: () => void;
  onEdit?: (memory: Memory) => void;
  onDelete?: (memoryId: string) => void;
}

export const MemoryInspectionCard: React.FC<MemoryInspectionCardProps> = ({
  memory,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const handleDeleteConfirm = () => {
    onDelete?.(memory.id);
  };

  return (
    <div
      role="region"
      aria-label="Memory details card"
      className="overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/95 shadow-2xl backdrop-blur-xl transition"
    >
      {/* Header Image or Fallback Header */}
      {memory.photos && memory.photos.length > 0 ? (
        <div className="relative h-44 w-full overflow-hidden bg-slate-950">
          <img
            src={memory.photos[0].publicUrl}
            alt={memory.title}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close card"
            className="absolute right-2 top-2 rounded-full bg-slate-900/80 p-1.5 text-slate-300 backdrop-blur-md transition hover:bg-slate-900 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
            <MapPin className="h-3.5 w-3.5" />
            <span>Memory Details</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close card"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Memory Content */}
      <div className="space-y-2 p-4">
        <h3 className="text-sm font-semibold text-white">{memory.title}</h3>

        {memory.locationName && (
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <MapPin className="h-3 w-3 shrink-0 text-sky-400" />
            <span className="truncate">{memory.locationName}</span>
          </p>
        )}

        <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <Calendar className="h-3 w-3 shrink-0 text-slate-400" />
          <span>{new Date(memory.visitedAt).toLocaleDateString()}</span>
        </p>

        {memory.story && (
          <p className="line-clamp-4 border-t border-slate-800/80 pt-2 text-xs leading-relaxed text-slate-300">
            {memory.story}
          </p>
        )}
      </div>

      {/* Action Toolbar or Delete Confirmation */}
      <div className="border-t border-slate-800/80 bg-slate-950/40 px-4 py-2.5">
        {isConfirmingDelete ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Delete this memory permanently?</span>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(false)}
                aria-label="Cancel delete"
                className="rounded-md border border-slate-700 bg-slate-800/60 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                aria-label="Confirm delete"
                className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white shadow-sm transition hover:bg-rose-500 active:scale-95"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(memory)}
                aria-label="Edit memory"
                className="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white active:scale-95"
              >
                <Edit3 className="h-3 w-3 text-sky-400" />
                <span>Edit</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(true)}
                aria-label="Delete memory"
                className="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-400 active:scale-95"
              >
                <Trash2 className="h-3 w-3 text-rose-400" />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MemoryInspectionCard;
