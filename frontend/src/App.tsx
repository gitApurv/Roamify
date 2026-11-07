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
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 font-sans">
      {/* Top Navigation */}
      <header className="h-14 border-b border-slate-800 bg-slate-900/80 backdrop-blur px-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
            <Compass className="w-5 h-5 animate-spin-slow" />
          </div>
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
            Roamify
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 ml-2">
            Memory Vault
          </span>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800/80 px-3 py-1 rounded-full border border-slate-700">
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus === 'Connected' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span>API: {backendStatus}</span>
          </div>

          <button className="flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition shadow-sm">
            <Plus className="w-3.5 h-3.5" />
            <span>New Journey</span>
          </button>
        </div>
      </header>

      {/* Main Canvas Area */}
      <main className="flex-1 relative flex items-center justify-center bg-radial-gradient p-8">
        <div className="max-w-md w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-xl text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 mb-4">
            <Globe className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-semibold text-white tracking-tight">Your Travel Canvas Awaits</h2>
          <p className="text-sm text-slate-400 mt-2">
            Double-tap anywhere on the world map to drop a memory pin, attach photos, and relive your journey.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 text-left">
            <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
              <div className="flex items-center gap-2 text-sky-400 text-xs font-medium mb-1">
                <MapPin className="w-4 h-4" />
                <span>Spatial Pins</span>
              </div>
              <p className="text-xs text-slate-400">Capture exact coordinates, dates & photo memories.</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
              <div className="flex items-center gap-2 text-indigo-400 text-xs font-medium mb-1">
                <Sparkles className="w-4 h-4" />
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
