import type { SQLiteDatabase } from 'expo-sqlite';

import { newId } from '@/lib/id';

export type PhotoOwner = 'catch' | 'spot' | 'lure' | 'session';

export interface PhotoRow {
  id: string;
  owner_type: PhotoOwner;
  owner_id: string;
  uri: string;
  width: number | null;
  height: number | null;
}

export async function insertPhoto(
  db: SQLiteDatabase,
  p: { ownerType: PhotoOwner; ownerId: string; uri: string; width: number; height: number },
): Promise<string> {
  const id = newId();
  const now = Date.now();
  const sortRow = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM photos WHERE owner_type = ? AND owner_id = ?',
    p.ownerType,
    p.ownerId,
  );
  await db.runAsync(
    `INSERT INTO photos (id, owner_type, owner_id, uri, width, height, taken_at, sort, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    p.ownerType,
    p.ownerId,
    p.uri,
    p.width,
    p.height,
    now,
    sortRow?.n ?? 0,
    now,
  );
  return id;
}

export function listPhotos(db: SQLiteDatabase, ownerType: PhotoOwner, ownerId: string): Promise<PhotoRow[]> {
  return db.getAllAsync<PhotoRow>(
    'SELECT id, owner_type, owner_id, uri, width, height FROM photos WHERE owner_type = ? AND owner_id = ? ORDER BY sort',
    ownerType,
    ownerId,
  );
}

export async function deletePhotoRow(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('UPDATE catches SET cover_photo_id = NULL WHERE cover_photo_id = ?', id);
  await db.runAsync('DELETE FROM photos WHERE id = ?', id);
}
