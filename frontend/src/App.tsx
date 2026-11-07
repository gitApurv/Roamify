import { useEffect, useState, useCallback } from 'react';
import Navbar from './components/Layout/Navbar';
import WorldMap from './components/Map/WorldMap';
import FootprintHUD from './components/Layout/FootprintHUD';
import CaptureMemoryModal, { MemoryFormData } from './components/Memory/CaptureMemoryModal';
import apiClient from './services/apiClient';
import { Coordinates, FootprintStats, Trip, UserProfile } from './types';
import { Sparkles, MapPin } from 'lucide-react';

export default function App() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [stats, setStats] = useState<FootprintStats | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [apiStatus, setApiStatus] = useState<'Connected' | 'Offline' | 'Checking'>('Checking');
  const [loadingStats, setLoadingStats] = useState<boolean>(true);
  const [lastPinnedCoords, setLastPinnedCoords] = useState<Coordinates | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalCoords, setModalCoords] = useState<Coordinates | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      try {
        const health = await apiClient.getHealth();
        if (isMounted) {
          setApiStatus(health.status === 'UP' ? 'Connected' : 'Offline');
        }
      } catch {
        if (isMounted) setApiStatus('Offline');
      }

      try {
        const tripsData = await apiClient.getTrips();
        if (isMounted) setTrips(tripsData);
      } catch {
        // Handled silently for unauthenticated / initial guest state
      }

      try {
        const statsData = await apiClient.getFootprintStats();
        if (isMounted) setStats(statsData);
      } catch {
        if (isMounted) {
          setStats({
            countriesVisitedCount: 0,
            countries: [],
            totalDistanceKm: 0,
            totalDistanceMiles: 0,
            totalTrips: 0,
            totalMemories: 0,
          });
        }
      } finally {
        if (isMounted) setLoadingStats(false);
      }

      try {
        const profile = await apiClient.getProfile();
        if (isMounted) setUserProfile(profile);
      } catch {
        // Handled silently for unauthenticated guest state
      }
    }

    void loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDoubleTap = useCallback((coords: Coordinates) => {
    setLastPinnedCoords(coords);
    setModalCoords(coords);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleSaveMemory = useCallback(async (data: MemoryFormData) => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('latitude', String(data.latitude));
    formData.append('longitude', String(data.longitude));
    formData.append('visitedAt', data.visitedAt);

    if (data.story) formData.append('story', data.story);
    if (data.tripId) formData.append('tripId', data.tripId);
    if (data.locationName) formData.append('locationName', data.locationName);
    if (data.country) formData.append('country', data.country);
    if (data.transportMode) formData.append('transportMode', data.transportMode);
    if (data.photo) formData.append('photo', data.photo);

    await apiClient.createMemory(formData);

    try {
      const updatedStats = await apiClient.getFootprintStats();
      setStats(updatedStats);
    } catch {
      // Handled silently
    }
  }, []);

  const handleNewTrip = useCallback(() => {
    // Prepared for Trip Creation modal in upcoming task
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 font-sans text-slate-100 antialiased">
      {/* Shell Navbar */}
      <Navbar
        trips={trips}
        selectedTripId={selectedTripId}
        onSelectTrip={setSelectedTripId}
        onNewTrip={handleNewTrip}
        apiStatus={apiStatus}
        userProfile={userProfile}
      />

      {/* Main Interactive Map Viewport */}
      <main className="relative flex-1 overflow-hidden">
        <WorldMap onDoubleTap={handleDoubleTap} />

        {/* Floating Footprint HUD (Top Left Overlay) */}
        <div className="pointer-events-none absolute left-4 top-4 z-10">
          <div className="pointer-events-auto">
            <FootprintHUD stats={stats} loading={loadingStats} />
          </div>
        </div>

        {/* Double-tap instruction pill / pin notification (Bottom Center Overlay) */}
        <div className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/90 px-4 py-2 text-xs font-medium text-slate-200 shadow-xl backdrop-blur-md">
            {lastPinnedCoords ? (
              <>
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                <span>
                  Pinned at ({lastPinnedCoords.latitude}, {lastPinnedCoords.longitude})
                </span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                <span>Double-click anywhere on the map to drop a memory pin</span>
              </>
            )}
          </div>
        </div>

        {/* Capture Memory Modal */}
        {modalCoords && (
          <CaptureMemoryModal
            isOpen={isModalOpen}
            latitude={modalCoords.latitude}
            longitude={modalCoords.longitude}
            onClose={handleCloseModal}
            onSave={handleSaveMemory}
            trips={trips}
            initialTripId={selectedTripId}
          />
        )}
      </main>
    </div>
  );
}
