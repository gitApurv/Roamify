import maplibregl from 'maplibre-gl';
import { Memory } from '../../types';

export function getTransportIconSvg(mode?: string | null): string {
  switch (mode?.toUpperCase()) {
    case 'FLIGHT':
    case 'PLANE':
      return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`;
    case 'TRAIN':
      return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/></svg>`;
    case 'CAR':
    case 'DRIVE':
    case 'ROAD':
      return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`;
    case 'BOAT':
    case 'SHIP':
      return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/></svg>`;
    case 'WALK':
    case 'HIKE':
    case 'FOOT':
    default:
      return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 16 3-3 3 3-3 3z"/><path d="m14 4 3-3 3 3-3 3z"/></svg>`;
  }
}

export function createMarkerElement(
  memory: Memory,
  sequenceNumber?: number,
  onSelect?: (memory: Memory) => void
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'group relative flex flex-col items-center cursor-pointer select-none';
  container.setAttribute('data-memory-id', memory.id);
  container.setAttribute('title', memory.title);
  container.setAttribute('role', 'button');
  container.setAttribute('aria-label', `Select memory ${memory.title}`);
  container.setAttribute('tabindex', '0');

  const isTripStop = Boolean(memory.tripId);
  const badgeColor = isTripStop
    ? 'bg-gradient-to-tr from-sky-600 to-indigo-600 text-white shadow-sky-500/30'
    : 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-emerald-500/30';

  const badgeIcon = getTransportIconSvg(memory.transportMode);

  container.innerHTML = `
    <div class="relative flex items-center justify-center transform transition-transform duration-200 group-hover:scale-110">
      <!-- Outer Glow -->
      <div class="absolute -inset-1 rounded-full ${
        isTripStop ? 'bg-sky-500/30' : 'bg-emerald-500/30'
      } blur-sm opacity-0 group-hover:opacity-100 transition-opacity"></div>
      
      <!-- Main Marker Bubble -->
      <div class="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/90 ${badgeColor} shadow-lg font-bold text-xs tracking-tight">
        ${sequenceNumber !== undefined ? sequenceNumber : '•'}
      </div>

      <!-- Transport Mode Floating Chip -->
      ${
        memory.transportMode
          ? `<div class="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-200 shadow-md">
              ${badgeIcon}
            </div>`
          : ''
      }
    </div>

    <!-- Triangle Pointer Tip -->
    <div class="w-0 h-0 -mt-0.5 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] ${
      isTripStop ? 'border-t-indigo-600' : 'border-t-teal-500'
    }"></div>
  `;

  if (onSelect) {
    container.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelect(memory);
    });
  }

  return container;
}

export function syncMarkers(
  map: maplibregl.Map,
  memories: Memory[],
  onSelect?: (memory: Memory) => void
): () => void {
  const activeMarkers: maplibregl.Marker[] = [];

  // Group trip memories by tripId to compute each trip's sequential 1-based stop numbering
  const tripStopIndices = new Map<string, number>();
  const tripMemoriesMap = new Map<string, Memory[]>();

  memories.forEach((m) => {
    if (m.tripId) {
      const list = tripMemoriesMap.get(m.tripId) || [];
      list.push(m);
      tripMemoriesMap.set(m.tripId, list);
    }
  });

  tripMemoriesMap.forEach((tripMemories) => {
    tripMemories.sort((a, b) => {
      const seqA = a.sequenceOrder ?? 0;
      const seqB = b.sequenceOrder ?? 0;
      if (seqA !== seqB) {
        return seqA - seqB;
      }
      return new Date(a.visitedAt).getTime() - new Date(b.visitedAt).getTime();
    });

    tripMemories.forEach((mem, idx) => {
      tripStopIndices.set(mem.id, idx + 1);
    });
  });

  // Sort memories by sequenceOrder if available for deterministic render order
  const sorted = [...memories].sort((a, b) => {
    if (a.sequenceOrder !== b.sequenceOrder) {
      return (a.sequenceOrder ?? 0) - (b.sequenceOrder ?? 0);
    }
    return new Date(a.visitedAt).getTime() - new Date(b.visitedAt).getTime();
  });

  sorted.forEach((memory) => {
    const sequenceNumber = memory.tripId ? tripStopIndices.get(memory.id) : undefined;
    const el = createMarkerElement(memory, sequenceNumber, onSelect);
    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([memory.longitude, memory.latitude])
      .addTo(map);

    activeMarkers.push(marker);
  });

  return () => {
    activeMarkers.forEach((marker) => marker.remove());
    activeMarkers.length = 0;
  };
}

export default {
  createMarkerElement,
  syncMarkers,
};
