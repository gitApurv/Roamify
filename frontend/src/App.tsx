import { useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import Navbar from './components/Layout/Navbar';
import WorldMap from './components/Map/WorldMap';
import FootprintHUD from './components/Layout/FootprintHUD';
import CaptureMemoryModal, { MemoryFormData } from './components/Memory/CaptureMemoryModal';
import RelivePlayer from './components/Relive/RelivePlayer';
import AuthModal from './components/Auth/AuthModal';
import CreateTripModal from './components/Trip/CreateTripModal';
import MemoryInspectionCard from './components/Memory/MemoryInspectionCard';
import EditMemoryModal from './components/Memory/EditMemoryModal';
import ProfileSettingsModal from './components/Profile/ProfileSettingsModal';
import { exportVaultData } from './services/exportService';
import apiClient, {
  CreateTripRequest,
  UpdateMemoryRequest,
  UpdateProfileRequest,
} from './services/apiClient';
import { supabase, signOut as supabaseSignOut } from './services/supabaseClient';
import { Coordinates, FootprintStats, Memory, Trip, UserProfile } from './types';
import { Sparkles, MapPin } from 'lucide-react';

export default function App() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [stats, setStats] = useState<FootprintStats | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [apiStatus, setApiStatus] = useState<'Connected' | 'Offline' | 'Checking'>('Checking');
  const [loadingStats, setLoadingStats] = useState<boolean>(true);
  const [lastPinnedCoords, setLastPinnedCoords] = useState<Coordinates | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalCoords, setModalCoords] = useState<Coordinates | null>(null);

  // Authentication State
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Trip Creation Modal State
  const [isTripModalOpen, setIsTripModalOpen] = useState(false);

  // Edit Memory Modal State
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);

  // Profile Settings Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Relive Cinematic Playback State
  const [isReliveActive, setIsReliveActive] = useState(false);
  const [reliveIndex, setReliveIndex] = useState(0);
  const [isRelivePlaying, setIsRelivePlaying] = useState(false);
  const [reliveSpeedMultiplier, setReliveSpeedMultiplier] = useState(1);

  const loadData = useCallback(async () => {
    try {
      const health = await apiClient.getHealth();
      setApiStatus(health.status === 'UP' ? 'Connected' : 'Offline');
    } catch {
      setApiStatus('Offline');
    }

    try {
      const tripsData = await apiClient.getTrips();
      setTrips(tripsData);
    } catch {
      // Handled silently for unauthenticated guest state
    }

    try {
      const memoriesData = await apiClient.getMemories(selectedTripId || undefined);
      setMemories(memoriesData);
    } catch {
      // Handled silently
    }

    try {
      const statsData = await apiClient.getFootprintStats();
      setStats(statsData);
    } catch {
      setStats({
        countriesVisitedCount: 0,
        countries: [],
        totalDistanceKm: 0,
        totalDistanceMiles: 0,
        totalTrips: 0,
        totalMemories: 0,
      });
    } finally {
      setLoadingStats(false);
    }

    try {
      const profile = await apiClient.getProfile();
      setUserProfile(profile);
    } catch {
      // Handled silently for unauthenticated guest state
    }
  }, [selectedTripId]);

  // Initial Auth & Session listener
  useEffect(() => {
    let isMounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setUser(session?.user ?? null);
      apiClient.setAuthToken(session?.access_token ?? null);
      void loadData();
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [loadData]);

  const handleSignOut = useCallback(async () => {
    try {
      await supabaseSignOut();
    } catch {
      // Handled silently
    }
    setUser(null);
    apiClient.setAuthToken(null);
    setTrips([]);
    setMemories([]);
    setSelectedTripId(null);
    setSelectedMemory(null);
    setUserProfile(null);
    setStats({
      countriesVisitedCount: 0,
      countries: [],
      totalDistanceKm: 0,
      totalDistanceMiles: 0,
      totalTrips: 0,
      totalMemories: 0,
    });
  }, []);

  // Filter trip stops sorted for Relive playback
  const reliveStops = memories
    .filter((m) => (selectedTripId ? m.tripId === selectedTripId : Boolean(m.tripId)))
    .sort((a, b) => {
      if (a.sequenceOrder !== b.sequenceOrder) {
        return a.sequenceOrder - b.sequenceOrder;
      }
      return new Date(a.visitedAt).getTime() - new Date(b.visitedAt).getTime();
    });

  // Automated Relive Progression Loop
  useEffect(() => {
    if (!isReliveActive || !isRelivePlaying || reliveStops.length <= 1) return;

    const stepDuration = 5500 / reliveSpeedMultiplier;
    const timer = setTimeout(() => {
      setReliveIndex((prev) => {
        if (prev < reliveStops.length - 1) {
          return prev + 1;
        } else {
          setIsRelivePlaying(false);
          return prev;
        }
      });
    }, stepDuration);

    return () => clearTimeout(timer);
  }, [isReliveActive, isRelivePlaying, reliveIndex, reliveStops.length, reliveSpeedMultiplier]);

  const handleStartRelive = useCallback(() => {
    setIsReliveActive(true);
    setReliveIndex(0);
    setIsRelivePlaying(reliveStops.length > 1);
    setSelectedMemory(null);
  }, [reliveStops.length]);

  const handleCloseRelive = useCallback(() => {
    setIsReliveActive(false);
    setIsRelivePlaying(false);
    setReliveIndex(0);
  }, []);

  const handleToggleRelivePlay = useCallback(() => {
    if (!isRelivePlaying && reliveIndex >= reliveStops.length - 1) {
      setReliveIndex(0);
      setIsRelivePlaying(true);
    } else {
      setIsRelivePlaying((prev) => !prev);
    }
  }, [isRelivePlaying, reliveIndex, reliveStops.length]);

  const handleSelectTrip = useCallback(async (tripId: string | null) => {
    setSelectedTripId(tripId);
    setSelectedMemory(null);
    try {
      const data = await apiClient.getMemories(tripId || undefined);
      setMemories(data);
    } catch {
      setMemories([]);
    }
  }, []);

  const handleDoubleTap = useCallback((coords: Coordinates) => {
    setLastPinnedCoords(coords);
    setModalCoords(coords);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleSaveMemory = useCallback(
    async (data: MemoryFormData) => {
      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('latitude', String(data.latitude));
      formData.append('longitude', String(data.longitude));
      formData.append('visitedAt', data.visitedAt);

      if (data.story) formData.append('story', data.story);
      if (data.tripId) {
        formData.append('tripId', data.tripId);
        const tripMemoriesCount = memories.filter((m) => m.tripId === data.tripId).length;
        formData.append('sequenceOrder', String(tripMemoriesCount));
      }
      if (data.locationName) formData.append('locationName', data.locationName);
      if (data.country) formData.append('country', data.country);
      if (data.transportMode) formData.append('transportMode', data.transportMode);
      if (data.photo) formData.append('photo', data.photo);

      await apiClient.createMemory(formData);

      try {
        const updatedMemories = await apiClient.getMemories(selectedTripId || undefined);
        setMemories(updatedMemories);
      } catch {
        // Handled silently
      }

      try {
        const updatedStats = await apiClient.getFootprintStats();
        setStats(updatedStats);
      } catch {
        // Handled silently
      }
    },
    [memories, selectedTripId]
  );

  const handleNewTrip = useCallback(() => {
    setIsTripModalOpen(true);
  }, []);

  const handleCreateTrip = useCallback(async (data: CreateTripRequest) => {
    const created = await apiClient.createTrip(data);
    setTrips((prev) => [created, ...prev]);
    setSelectedTripId(created.id);
  }, []);

  const handleDeleteMemory = useCallback(
    async (memoryId: string) => {
      await apiClient.deleteMemory(memoryId);
      setSelectedMemory(null);
      try {
        const updatedMemories = await apiClient.getMemories(selectedTripId || undefined);
        setMemories(updatedMemories);
      } catch {
        setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      }
      try {
        const updatedStats = await apiClient.getFootprintStats();
        setStats(updatedStats);
      } catch {
        // Handled silently
      }
    },
    [selectedTripId]
  );

  const handleSaveEditMemory = useCallback(
    async (memoryId: string, updatedData: UpdateMemoryRequest) => {
      const updated = await apiClient.updateMemory(memoryId, updatedData);
      setSelectedMemory(updated);
      try {
        const updatedMemories = await apiClient.getMemories(selectedTripId || undefined);
        setMemories(updatedMemories);
      } catch {
        setMemories((prev) => prev.map((m) => (m.id === memoryId ? updated : m)));
      }
    },
    [selectedTripId]
  );

  const handleSaveProfile = useCallback(async (data: UpdateProfileRequest) => {
    const updated = await apiClient.updateProfile(data);
    setUserProfile(updated);
  }, []);

  const handleToggleUnit = useCallback(async () => {
    const currentUnit = (userProfile?.preferredUnit as 'km' | 'mi') || 'km';
    const nextUnit: 'km' | 'mi' = currentUnit === 'mi' ? 'km' : 'mi';
    setUserProfile((prev) => (prev ? { ...prev, preferredUnit: nextUnit } : null));
    try {
      await apiClient.updateProfile({ preferredUnit: nextUnit });
    } catch {
      // Handled silently
    }
  }, [userProfile?.preferredUnit]);

  const handleExportVault = useCallback(() => {
    exportVaultData({
      profile: userProfile,
      trips,
      memories,
      stats,
    });
  }, [userProfile, trips, memories, stats]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 font-sans text-slate-100 antialiased">
      {/* Shell Navbar */}
      <Navbar
        trips={trips}
        selectedTripId={selectedTripId}
        onSelectTrip={handleSelectTrip}
        onNewTrip={handleNewTrip}
        onRelive={handleStartRelive}
        onExportVault={handleExportVault}
        apiStatus={apiStatus}
        userProfile={userProfile}
        user={user}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      {/* Main Interactive Map Viewport */}
      <main className="relative flex-1 overflow-hidden">
        <WorldMap
          memories={memories}
          visitedCountries={stats?.countries || []}
          onSelectMemory={setSelectedMemory}
          onDoubleTap={handleDoubleTap}
          reliveStop={isReliveActive ? reliveStops[reliveIndex] : null}
          reliveNextStop={isReliveActive ? reliveStops[reliveIndex + 1] : null}
          reliveSpeedMultiplier={reliveSpeedMultiplier}
        />

        {/* Floating Footprint HUD (Top Left Overlay, hidden in Relive Mode) */}
        {!isReliveActive && (
          <div className="pointer-events-none absolute left-4 top-4 z-10">
            <div className="pointer-events-auto">
              <FootprintHUD
                stats={stats}
                loading={loadingStats}
                unit={(userProfile?.preferredUnit as 'km' | 'mi') || 'km'}
                onToggleUnit={handleToggleUnit}
              />
            </div>
          </div>
        )}

        {/* Selected Memory Inspection Card (Top Right Overlay, hidden in Relive Mode) */}
        {!isReliveActive && selectedMemory && (
          <div className="animate-in fade-in slide-in-from-top-4 pointer-events-none absolute right-4 top-4 z-20 w-80 max-w-[calc(100vw-2rem)]">
            <div className="pointer-events-auto">
              <MemoryInspectionCard
                memory={selectedMemory}
                onClose={() => setSelectedMemory(null)}
                onEdit={(mem) => setEditingMemory(mem)}
                onDelete={handleDeleteMemory}
              />
            </div>
          </div>
        )}

        {/* Double-tap instruction pill / pin notification (Bottom Center Overlay, hidden in Relive Mode) */}
        {!isReliveActive && (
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
        )}

        {/* Relive Cinematic Player Overlay */}
        {isReliveActive && (
          <RelivePlayer
            stops={reliveStops}
            currentIndex={reliveIndex}
            onStopChange={setReliveIndex}
            isPlaying={isRelivePlaying}
            onTogglePlay={handleToggleRelivePlay}
            onClose={handleCloseRelive}
            speedMultiplier={reliveSpeedMultiplier}
            onSpeedChange={setReliveSpeedMultiplier}
          />
        )}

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

        {/* Authentication Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => {
            void loadData();
          }}
        />

        {/* Create Trip Modal */}
        <CreateTripModal
          isOpen={isTripModalOpen}
          onClose={() => setIsTripModalOpen(false)}
          onSubmit={handleCreateTrip}
        />

        {/* Edit Memory Modal */}
        <EditMemoryModal
          key={editingMemory?.id}
          isOpen={Boolean(editingMemory)}
          memory={editingMemory}
          onClose={() => setEditingMemory(null)}
          onSave={handleSaveEditMemory}
        />

        {/* Profile Settings Modal */}
        <ProfileSettingsModal
          key={userProfile?.id || 'profile'}
          isOpen={isProfileModalOpen}
          profile={userProfile}
          onClose={() => setIsProfileModalOpen(false)}
          onSave={handleSaveProfile}
        />
      </main>
    </div>
  );
}
