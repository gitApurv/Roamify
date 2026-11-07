import { useEffect, useState } from 'react';
import { MapPin, Compass, Plus, Sparkles, Globe } from 'lucide-react';

export default function App() {
  const [backendStatus, setBackendStatus] = useState<string>('Checking...');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setBackendStatus(data.status === 'UP' ? 'Connected' : 'Offline'))
      .catch(() => setBackendStatus('Backend Offline'));
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 font-sans text-slate-100">
      {/* Top Navigation */}
      <header className="z-10 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900/80 px-6 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/40 bg-sky-500/20 text-sky-400">
            <Compass className="animate-spin-slow h-5 w-5" />
          </div>
          <span className="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-lg font-bold tracking-tight text-transparent">
            Roamify
          </span>
          <span className="ml-2 rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
            Memory Vault
          </span>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs text-slate-400">
            <span
              className={`h-2 w-2 rounded-full ${
                backendStatus === 'Connected' ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>API: {backendStatus}</span>
          </div>

          <button className="flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-sky-500">
            <Plus className="h-3.5 w-3.5" />
            <span>New Journey</span>
          </button>
        </div>
      </header>

      {/* Main Canvas Area */}
      <main className="bg-radial-gradient relative flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-500/20 bg-sky-500/10 text-sky-400">
            <Globe className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Your Travel Canvas Awaits
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Double-tap anywhere on the world map to drop a memory pin, attach photos, and relive
            your journey.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 text-left">
            <div className="rounded-lg border border-slate-700/50 bg-slate-800/50 p-3">
              <div className="mb-1 flex items-center gap-2 text-xs font-medium text-sky-400">
                <MapPin className="h-4 w-4" />
                <span>Spatial Pins</span>
              </div>
              <p className="text-xs text-slate-400">
                Capture exact coordinates, dates & photo memories.
              </p>
            </div>
            <div className="rounded-lg border border-slate-700/50 bg-slate-800/50 p-3">
              <div className="mb-1 flex items-center gap-2 text-xs font-medium text-indigo-400">
                <Sparkles className="h-4 w-4" />
                <span>Relive Mode</span>
              </div>
              <p className="text-xs text-slate-400">Cinematic 3D flyovers across your adventure.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
