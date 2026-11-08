import { FootprintStats, Memory, Trip, UserProfile } from '../types';

export interface RoamifyVaultExport {
  version: '1.0';
  generator: 'Roamify Travel Vault';
  exportedAt: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    displayName?: string | null;
    bio?: string | null;
    homeCountry?: string | null;
    homeCity?: string | null;
    preferredUnit?: string | null;
    preferredCurrency?: string | null;
    avatarUrl?: string | null;
  } | null;
  stats?: FootprintStats | null;
  trips: Trip[];
  memories: Memory[];
}

export interface ExportVaultParams {
  profile: UserProfile | null;
  trips: Trip[];
  memories: Memory[];
  stats?: FootprintStats | null;
}

/**
 * Compiles current user profile, trips, memories, and footprint statistics
 * into a standardized, zero-lock-in portable JSON data structure.
 */
export function generateVaultExport({
  profile,
  trips = [],
  memories = [],
  stats = null,
}: ExportVaultParams): RoamifyVaultExport {
  const userPayload = profile
    ? {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        displayName: profile.displayName || profile.fullName,
        bio: profile.bio ?? null,
        homeCountry: profile.homeCountry ?? null,
        homeCity: profile.homeCity ?? null,
        preferredUnit: profile.preferredUnit ?? null,
        preferredCurrency: profile.preferredCurrency ?? null,
        avatarUrl: profile.avatarUrl ?? null,
      }
    : null;

  return {
    version: '1.0',
    generator: 'Roamify Travel Vault',
    exportedAt: new Date().toISOString(),
    user: userPayload,
    stats: stats ?? null,
    trips,
    memories,
  };
}

/**
 * Triggers client-side browser download of the export payload as a formatted .json file.
 */
export function triggerVaultDownload(
  exportData: RoamifyVaultExport,
  customFileName?: string
): void {
  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const objectUrl = URL.createObjectURL(blob);

  const defaultDateStr = new Date().toISOString().split('T')[0];
  const fileName = customFileName || `roamify-vault-${defaultDateStr}.json`;

  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  URL.revokeObjectURL(objectUrl);
}

/**
 * Convenience method to generate and trigger the download of vault data in one call.
 */
export function exportVaultData(
  params: ExportVaultParams,
  customFileName?: string
): RoamifyVaultExport {
  const payload = generateVaultExport(params);
  triggerVaultDownload(payload, customFileName);
  return payload;
}
