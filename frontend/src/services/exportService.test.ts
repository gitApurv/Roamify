import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  generateVaultExport,
  triggerVaultDownload,
  exportVaultData,
  RoamifyVaultExport,
} from './exportService';
import { UserProfile, Trip, Memory, FootprintStats } from '../types';

describe('exportService', () => {
  const mockProfile: UserProfile = {
    id: 'user-42',
    email: 'traveler@roamify.app',
    fullName: 'Jane Doe',
    displayName: 'Jane Doe',
    bio: 'Wanderlust explorer',
    avatarUrl: 'https://example.com/avatar.jpg',
    homeCountry: 'Norway',
    homeCity: 'Oslo',
    preferredUnit: 'km',
    preferredCurrency: 'EUR',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-02T00:00:00Z',
  };

  const mockTrips: Trip[] = [
    {
      id: 'trip-1',
      userId: 'user-42',
      name: 'Nordic Fjords Expedition',
      description: 'Journey across western Norway',
      startDate: '2026-06-01',
      endDate: '2026-06-15',
      coverPhotoUrl: 'https://example.com/fjords.jpg',
      isPublic: true,
      memoriesCount: 1,
      createdAt: '2026-06-01T10:00:00Z',
      updatedAt: '2026-06-01T10:00:00Z',
    },
  ];

  const mockMemories: Memory[] = [
    {
      id: 'mem-1',
      userId: 'user-42',
      tripId: 'trip-1',
      title: 'Geirangerfjord Viewpoint',
      story: 'Spectacular waterfall cascading down the valley',
      latitude: 62.1015,
      longitude: 7.0941,
      locationName: 'Geiranger, Norway',
      country: 'Norway',
      transportMode: 'CAR',
      visitedAt: '2026-06-02T14:30:00Z',
      sequenceOrder: 1,
      photos: [
        {
          id: 'photo-1',
          storagePath: 'user-42/mem-1/waterfall.jpg',
          publicUrl: 'https://example.com/waterfall.jpg',
          caption: 'Seven Sisters waterfall',
          displayOrder: 0,
          createdAt: '2026-06-02T14:35:00Z',
        },
      ],
      createdAt: '2026-06-02T14:35:00Z',
      updatedAt: '2026-06-02T14:35:00Z',
    },
  ];

  const mockStats: FootprintStats = {
    countriesVisitedCount: 1,
    countries: ['Norway'],
    totalDistanceKm: 420.5,
    totalDistanceMiles: 261.3,
    totalTrips: 1,
    totalMemories: 1,
  };

  describe('generateVaultExport', () => {
    it('generates a valid schema with version, timestamp, profile, trips, memories, and stats', () => {
      const exportData = generateVaultExport({
        profile: mockProfile,
        trips: mockTrips,
        memories: mockMemories,
        stats: mockStats,
      });

      expect(exportData.version).toBe('1.0');
      expect(exportData.generator).toBe('Roamify Travel Vault');
      expect(exportData.exportedAt).toBeDefined();
      expect(new Date(exportData.exportedAt).toISOString()).toBe(exportData.exportedAt);

      expect(exportData.user).toEqual({
        id: 'user-42',
        email: 'traveler@roamify.app',
        fullName: 'Jane Doe',
        displayName: 'Jane Doe',
        bio: 'Wanderlust explorer',
        avatarUrl: 'https://example.com/avatar.jpg',
        homeCountry: 'Norway',
        homeCity: 'Oslo',
        preferredUnit: 'km',
        preferredCurrency: 'EUR',
      });

      expect(exportData.trips).toHaveLength(1);
      expect(exportData.trips[0].name).toBe('Nordic Fjords Expedition');

      expect(exportData.memories).toHaveLength(1);
      expect(exportData.memories[0].title).toBe('Geirangerfjord Viewpoint');
      expect(exportData.memories[0].photos).toHaveLength(1);

      expect(exportData.stats).toEqual(mockStats);
    });

    it('handles null profile and empty collections gracefully without errors', () => {
      const exportData = generateVaultExport({
        profile: null,
        trips: [],
        memories: [],
        stats: null,
      });

      expect(exportData.version).toBe('1.0');
      expect(exportData.user).toBeNull();
      expect(exportData.trips).toEqual([]);
      expect(exportData.memories).toEqual([]);
      expect(exportData.stats).toBeNull();
    });
  });

  describe('triggerVaultDownload', () => {
    let originalCreateObjectURL: typeof URL.createObjectURL;
    let originalRevokeObjectURL: typeof URL.revokeObjectURL;
    let createObjectURLMock: ReturnType<typeof vi.fn>;
    let revokeObjectURLMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      originalCreateObjectURL = URL.createObjectURL;
      originalRevokeObjectURL = URL.revokeObjectURL;

      createObjectURLMock = vi.fn().mockReturnValue('blob:http://localhost:3000/mock-blob-uuid');
      revokeObjectURLMock = vi.fn();

      URL.createObjectURL = createObjectURLMock;
      URL.revokeObjectURL = revokeObjectURLMock;
    });

    afterEach(() => {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
      vi.restoreAllMocks();
    });

    it('creates a JSON blob, triggers an anchor click with custom or default filename, and revokes URL', () => {
      const sampleExport: RoamifyVaultExport = {
        version: '1.0',
        generator: 'Roamify Travel Vault',
        exportedAt: '2026-11-08T12:00:00.000Z',
        user: null,
        trips: [],
        memories: [],
        stats: null,
      };

      const appendChildSpy = vi.spyOn(document.body, 'appendChild');
      const removeChildSpy = vi.spyOn(document.body, 'removeChild');
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

      triggerVaultDownload(sampleExport, 'my-roamify-backup.json');

      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
      const createdBlob = createObjectURLMock.mock.calls[0][0] as Blob;
      expect(createdBlob).toBeInstanceOf(Blob);
      expect(createdBlob.type).toBe('application/json');

      expect(appendChildSpy).toHaveBeenCalled();
      const anchorElement = appendChildSpy.mock.calls.find(
        (args) => args[0] instanceof HTMLAnchorElement
      )?.[0] as HTMLAnchorElement;

      expect(anchorElement).toBeDefined();
      expect(anchorElement.download).toBe('my-roamify-backup.json');
      expect(anchorElement.href).toBe('blob:http://localhost:3000/mock-blob-uuid');

      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(removeChildSpy).toHaveBeenCalledWith(anchorElement);
      expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:http://localhost:3000/mock-blob-uuid');
    });

    it('defaults filename to roamify-vault-YYYY-MM-DD.json when no custom filename is provided', () => {
      const sampleExport: RoamifyVaultExport = {
        version: '1.0',
        generator: 'Roamify Travel Vault',
        exportedAt: '2026-11-08T12:00:00.000Z',
        user: null,
        trips: [],
        memories: [],
        stats: null,
      };

      const appendChildSpy = vi.spyOn(document.body, 'appendChild');
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

      triggerVaultDownload(sampleExport);

      const anchorElement = appendChildSpy.mock.calls.find(
        (args) => args[0] instanceof HTMLAnchorElement
      )?.[0] as HTMLAnchorElement;

      expect(anchorElement.download).toMatch(/^roamify-vault-\d{4}-\d{2}-\d{2}\.json$/);
    });
  });

  describe('exportVaultData', () => {
    beforeEach(() => {
      URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('combines generation and download trigger and returns the generated export data', () => {
      const result = exportVaultData({
        profile: mockProfile,
        trips: mockTrips,
        memories: mockMemories,
        stats: mockStats,
      });

      expect(result.version).toBe('1.0');
      expect(result.memories).toHaveLength(1);
      expect(result.trips).toHaveLength(1);
      expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    });
  });
});
