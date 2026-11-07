import React from 'react';
import { MapPin, Calendar, Sparkles, Quote } from 'lucide-react';
import { Memory } from '../../types';
import { getTransportIconSvg } from '../Map/Markers';

export interface StoryCardProps {
  memory: Memory;
  currentIndex: number;
  totalStops: number;
  className?: string;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  memory,
  currentIndex,
  totalStops,
  className = '',
}) => {
  const photo = memory.photos.length > 0 ? memory.photos[0] : null;

  return (
    <div
      data-testid="relive-story-card"
      className={`w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/90 shadow-2xl backdrop-blur-xl transition-all duration-300 ${className}`}
    >
      {/* Photo Header (if available) */}
      {photo ? (
        <div className="relative h-48 w-full overflow-hidden bg-slate-950">
          <img
            src={photo.publicUrl}
            alt={memory.title}
            className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
            <span className="flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-950/80 px-2.5 py-1 text-[11px] font-semibold text-sky-300 backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              Stop {currentIndex + 1} of {totalStops}
            </span>
            {memory.transportMode && (
              <span
                dangerouslySetInnerHTML={{ __html: getTransportIconSvg(memory.transportMode) }}
                className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 text-slate-200 backdrop-blur-md"
              />
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-800/40 px-5 py-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
            <Sparkles className="h-3.5 w-3.5" />
            Stop {currentIndex + 1} of {totalStops}
          </span>
          {memory.transportMode && (
            <span
              dangerouslySetInnerHTML={{ __html: getTransportIconSvg(memory.transportMode) }}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-200"
            />
          )}
        </div>
      )}

      {/* Body Details */}
      <div className="space-y-3 p-5">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white">{memory.title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            {memory.locationName && (
              <span className="flex items-center gap-1 text-slate-300">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span className="max-w-[180px] truncate">{memory.locationName}</span>
              </span>
            )}
            <span className="flex items-center gap-1 text-slate-400">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{new Date(memory.visitedAt).toLocaleDateString()}</span>
            </span>
          </div>
        </div>

        {/* Narrative Journal Reflection */}
        {memory.story ? (
          <div className="relative rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs italic leading-relaxed text-slate-200">
            <Quote className="absolute -top-2 left-3 h-4 w-4 fill-sky-500/10 text-sky-500/40" />
            <p className="pt-1">{memory.story}</p>
          </div>
        ) : (
          <p className="text-xs italic text-slate-500">No journal notes recorded for this stop.</p>
        )}
      </div>
    </div>
  );
};

export default StoryCard;
