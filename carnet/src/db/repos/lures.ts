import type { SQLiteDatabase } from 'expo-sqlite';

import type { LureType } from '@/domain/lures';
import { newId } from '@/lib/id';

export interface LureRow {
  id: string;
  type: LureType;
  brand: string | null;
  model: string | null;
  color: string | null;
  weight_g: number | null;
  length_cm: number | null;
  notes: string | null;
  photo_id: string | null;
  in_bag: number;
  is_favorite: number;
  archived: number;
  photo_uri: string | null;
  last_used: number | null;
  catches: number;
}

const SELECT = `
  SELECT l.*, p.uri AS photo_uri,
    (SELECT MAX(at) FROM lure_changes lc WHERE lc.lure_id = l.id) AS last_used,
    (SELECT COUNT(*) FROM events e WHERE e.lure_id = l.id AND e.kind = 'catch' AND e.deleted_at IS NULL) AS catches
  FROM lures l LEFT JOIN photos p ON p.id = l.photo_id
`;

export function listLures(db: SQLiteDatabase, { bagOnly = false, includeArchived = false } = {}): Promise<LureRow[]> {
  const where = ['l.deleted_at IS NULL'];
  if (!includeArchived) where.push('l.archived = 0');
  if (bagOnly) where.push('l.in_bag = 1');
  return db.getAllAsync<LureRow>(
    `${SELECT} WHERE ${where.join(' AND ')} ORDER BY l.in_bag DESC, COALESCE(last_used, 0) DESC, l.updated_at DESC`,
  );
}

export function getLure(db: SQLiteDatabase, id: string): Promise<LureRow | null> {
  return db.getFirstAsync<LureRow>(`${SELECT} WHERE l.id = ?`, id);
}

export async function createLure(db: SQLiteDatabase, patch: Partial<LurePatch> = {}): Promise<string> {
  const id = newId();
  const now = Date.now();
  await db.runAsync(
    'INSERT INTO lures (id, type, in_bag, created_at, updated_at) VALUES (?, ?, 1, ?, ?)',
    id,
    patch.type ?? 'soft_jighead',
    now,
    now,
  );
  if (Object.keys(patch).length) await updateLure(db, id, patch);
  return id;
}

export interface LurePatch {
  type: LureType;
  brand: string | null;
  model: string | null;
  color: string | null;
  weight_g: number | null;
  length_cm: number | null;
  notes: string | null;
  photo_id: string | null;
  in_bag: number;
  is_favorite: number;
  archived: number;
}
const COLS = ['type', 'brand', 'model', 'color', 'weight_g', 'length_cm', 'notes', 'photo_id', 'in_bag', 'is_favorite', 'archived'] as const;

export async function updateLure(db: SQLiteDatabase, id: string, patch: Partial<LurePatch>): Promise<void> {
  const keys = COLS.filter((k) => k in patch);
  if (!keys.length) return;
  await db.runAsync(
    `UPDATE lures SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
    ...keys.map((k) => patch[k] ?? null),
    Date.now(),
    id,
  );
}

export async function deleteLure(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('UPDATE lures SET deleted_at = ?, in_bag = 0, updated_at = ? WHERE id = ?', Date.now(), Date.now(), id);
}

/** Vide le sac (début de journée). */
export async function emptyBag(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('UPDATE lures SET in_bag = 0, updated_at = ? WHERE in_bag = 1', Date.now());
}
