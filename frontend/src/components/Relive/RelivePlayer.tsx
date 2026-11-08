import React from 'react';
import { Play, Pause, SkipBack, SkipForward, X, Gauge, Compass, RotateCcw } from 'lucide-react';
import { Memory } from '../../types';
import StoryCard from './StoryCard';

export interface RelivePlayerProps {
  stops: Memory[];
  currentIndex: number;
  onStopChange: (index: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onClose: () => void;
  speedMultiplier?: number;
  onSpeedChange?: (multiplier: number) => void;
}

const SPEED_OPTIONS = [1, 1.5, 2];

export const RelivePlayer: React.FC<RelivePlayerProps> = ({
  stops,
  currentIndex,
  onStopChange,
  isPlaying,
  onTogglePlay,
  onClose,
  speedMultiplier = 1,
  onSpeedChange,
}) => {
  // Gracefully handle empty stops state
  if (!stops || stops.length === 0) {
    return (
      <div
        data-testid="relive-empty-state"
        className="fixed bottom-8 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/95 px-6 py-4 text-xs text-slate-300 shadow-2xl backdrop-blur-xl"
      >
        <Compass className="h-4 w-4 shrink-0 text-sky-400" />
        <span>
          No stops in this trip yet. Double-click on the map to add memories to this trip!
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit relive"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const currentStop = stops[currentIndex] || stops[0];
  const isFirstStop = currentIndex <= 0;
  const isLastStop = currentIndex >= stops.length - 1;

  const handleNext = () => {
    if (!isLastStop) {
      onStopChange(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirstStop) {
      onStopChange(currentIndex - 1);
    }
  };

  const handleCycleSpeed = () => {
    if (!onSpeedChange) return;
    const nextIndex = (SPEED_OPTIONS.indexOf(speedMultiplier) + 1) % SPEED_OPTIONS.length;
    onSpeedChange(SPEED_OPTIONS[nextIndex]);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-6">
      {/* Top Floating Story Narration Card */}
      <div className="animate-in fade-in slide-in-from-top-4 pointer-events-auto self-end duration-300">
        <StoryCard memory={currentStop} currentIndex={currentIndex} totalStops={stops.length} />
      </div>

      {/* Bottom Floating Playback HUD Controls */}
      <div className="pointer-events-auto self-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-3 text-white shadow-2xl backdrop-blur-2xl">
          {/* Previous Stop Button */}
          <button
            type="button"
            onClick={handlePrev}
            disabled={isFirstStop}
            aria-label="Previous stop"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300 transition-colors hover:bg-slate-700/80 hover:text-white disabled:opacity-40 disabled:hover:bg-slate-800 disabled:hover:text-slate-300"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          {/* Play / Pause Toggle Button */}
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={stops.length <= 1}
            aria-label={isPlaying ? 'Pause' : isLastStop ? 'Play again' : 'Play'}
            title={isPlaying ? 'Pause playback' : isLastStop ? 'Play trip again from start' : 'Start playback'}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/30 transition-all hover:from-sky-400 hover:to-indigo-500 active:scale-95 disabled:opacity-50"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : isLastStop ? (
              <RotateCcw className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 fill-current pl-0.5" />
            )}
          </button>

          {/* Next Stop Button */}
          <button
            type="button"
            onClick={handleNext}
            disabled={isLastStop}
            aria-label="Next stop"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300 transition-colors hover:bg-slate-700/80 hover:text-white disabled:opacity-40 disabled:hover:bg-slate-800 disabled:hover:text-slate-300"
          >
            <SkipForward className="h-4 w-4" />
          </button>

          {/* Timeline Scrubber Control & Progress */}
          <div className="flex flex-col gap-1 px-3 sm:min-w-[190px]">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
              <span data-testid="scrubber-stop-indicator" className="font-semibold text-sky-400">
                Stop {currentIndex + 1} of {stops.length}
              </span>
              <span className="max-w-[110px] truncate text-slate-400">{currentStop.title}</span>
            </div>

            <div className="relative flex items-center">
              <input
                type="range"
                min={0}
                max={Math.max(stops.length - 1, 0)}
                value={currentIndex}
                onChange={(e) => onStopChange(Number(e.target.value))}
                aria-label="Timeline scrubber"
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-sky-400 transition hover:bg-slate-600 focus:outline-none"
              />
            </div>

            {/* Quick-jump stop dots */}
            <div className="flex items-center justify-between px-0.5 pt-0.5">
              {stops.map((stop, index) => {
                const isPassed = index <= currentIndex;
                const isCurrent = index === currentIndex;
                return (
                  <button
                    key={stop.id || index}
                    type="button"
                    title={`${index + 1}. ${stop.title}`}
                    onClick={() => onStopChange(index)}
                    aria-label={`Jump to stop ${index + 1}: ${stop.title}`}
                    className={`h-1.5 rounded-full transition-all ${
                      isCurrent
                        ? 'w-4 bg-sky-400 shadow-sm shadow-sky-400/50'
                        : isPassed
                          ? 'w-2 bg-sky-600/70 hover:bg-sky-500'
                          : 'w-1.5 bg-slate-700 hover:bg-slate-600'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          {/* Speed Multiplier Button */}
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label={`Speed: ${speedMultiplier}x`}
            className="flex items-center gap-1 rounded-xl bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700/80 hover:text-white"
          >
            <Gauge className="h-3.5 w-3.5 text-sky-400" />
            <span>{speedMultiplier}x</span>
          </button>

          {/* Exit Relive Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit relive"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/50 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default RelivePlayer;
