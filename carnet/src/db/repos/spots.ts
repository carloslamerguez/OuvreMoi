import type { SQLiteDatabase } from 'expo-sqlite';

import { nearest } from '@/domain/geo';
import { newId } from '@/lib/id';

export type WaterType = 'river' | 'pond' | 'lake' | 'canal' | 'reservoir' | 'sea' | 'other';
export const WATER_TYPE_LABELS: Record<WaterType, string> = {
  river: 'Rivière',
  pond: 'Étang',
  lake: 'Lac',
  canal: 'Canal',
  reservoir: 'Retenue',
  sea: 'Mer',
  other: 'Autre',
};
export type FishCategory = '1' | '2' | 'none' | 'unknown';
export const FISH_CATEGORY_LABELS: Record<FishCategory, string> = {
  '1': '1re catégorie',
  '2': '2e catégorie',
  none: 'Hors catégorie',
  unknown: 'Je ne sais pas',
};

export interface SpotRow {
  id: string;
  name: string;
  lat: number;
  lon: number;
  radius_m: number;
  water_type: WaterType | null;
  fish_category: FishCategory | null;
  access_notes: string | null;
  notes: string | null;
  photo_id: string | null;
  photo_uri: string | null;
  catches: number;
  sessions: number;
}

const SELECT = `
  SELECT s.*,
    (SELECT p.uri FROM photos p WHERE p.owner_type = 'spot' AND p.owner_id = s.id ORDER BY p.sort LIMIT 1) AS photo_uri,
    (SELECT p.id FROM photos p WHERE p.owner_type = 'spot' AND p.owner_id = s.id ORDER BY p.sort LIMIT 1) AS photo_id,
    (SELECT COUNT(*) FROM events e WHERE e.spot_id = s.id AND e.kind = 'catch' AND e.deleted_at IS NULL) AS catches,
    (SELECT COUNT(*) FROM sessions x WHERE x.spot_id = s.id AND x.deleted_at IS NULL) AS sessions
  FROM spots s
`;

export function listSpots(db: SQLiteDatabase): Promise<SpotRow[]> {
  return db.getAllAsync<SpotRow>(`${SELECT} WHERE s.deleted_at IS NULL ORDER BY s.updated_at DESC`);
}

export function getSpot(db: SQLiteDatabase, id: string): Promise<SpotRow | null> {
  return db.getFirstAsync<SpotRow>(`${SELECT} WHERE s.id = ?`, id);
}

export async function createSpot(db: SQLiteDatabase, p: { name: string; lat: number; lon: number }): Promise<string> {
  const id = newId();
  const now = Date.now();
  await db.runAsync(
    'INSERT INTO spots (id, name, lat, lon, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    p.name,
    p.lat,
    p.lon,
    now,
    now,
  );
  return id;
}

export interface SpotPatch {
  name: string;
  lat: number;
  lon: number;
  radius_m: number;
  water_type: WaterType | null;
  fish_category: FishCategory | null;
  access_notes: string | null;
  notes: string | null;
}
const COLS = ['name', 'lat', 'lon', 'radius_m', 'water_type', 'fish_category', 'access_notes', 'notes'] as const;

export async function updateSpot(db: SQLiteDatabase, id: string, patch: Partial<SpotPatch>): Promise<void> {
  const keys = COLS.filter((k) => k in patch);
  if (!keys.length) return;
  await db.runAsync(
    `UPDATE spots SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
    ...keys.map((k) => patch[k] ?? null),
    Date.now(),
    id,
  );
}

export async function deleteSpot(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE spots SET deleted_at = ?, updated_at = ? WHERE id = ?', Date.now(), Date.now(), id);
    await db.runAsync('UPDATE events SET spot_id = NULL WHERE spot_id = ?', id);
  });
}

/** Spot le plus proche dans son rayon de rattachement. */
export async function findSpotFor(db: SQLiteDatabase, lat: number, lon: number): Promise<{ id: string; name: string; distanceM: number } | null> {
  const spots = await db.getAllAsync<{ id: string; name: string; lat: number; lon: number; radius_m: number }>(
    'SELECT id, name, lat, lon, radius_m FROM spots WHERE deleted_at IS NULL',
  );
  const hit = nearest({ lat, lon }, spots.map((s) => ({ ...s, radiusM: s.radius_m })), { respectRadius: true });
  return hit ? { id: hit.item.id, name: hit.item.name, distanceM: hit.distanceM } : null;
}
