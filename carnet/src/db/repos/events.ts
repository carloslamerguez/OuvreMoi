import type { SQLiteDatabase } from 'expo-sqlite';

import { needsReview, type EventKind, type LocStatus, type WaterColumn } from '@/domain/events';
import { lureLabel, type LureType } from '@/domain/lures';
import { deviceTimeZone, newId } from '@/lib/id';

export interface Fix {
  lat: number;
  lon: number;
  accM: number | null;
  status: LocStatus;
}

export interface EventRow {
  id: string;
  kind: EventKind;
  occurred_at: number;
  tz: string;
  session_id: string | null;
  spot_id: string | null;
  lat: number | null;
  lon: number | null;
  acc_m: number | null;
  loc_status: LocStatus;
  species_id: string | null;
  lure_id: string | null;
  conditions_id: string | null;
  notes: string | null;
  // champs de catches (NULL si kind != 'catch')
  length_cm: number | null;
  weight_g: number | null;
  released: number | null;
  depth_m: number | null;
  water_column: WaterColumn | null;
  needs_review: number | null;
  marked_complete: number | null;
  cover_photo_id: string | null;
  // jointures
  species_name: string | null;
  cover_uri: string | null;
  spot_name: string | null;
  lure_type: LureType | null;
  lure_brand: string | null;
  lure_model: string | null;
  lure_color: string | null;
  lure_length: number | null;
  lure_weight: number | null;
}

const SELECT_EVENT = `
  SELECT e.id, e.kind, e.occurred_at, e.tz, e.session_id, e.spot_id, e.lat, e.lon, e.acc_m, e.loc_status,
         e.species_id, e.lure_id, e.conditions_id, e.notes,
         c.length_cm, c.weight_g, c.released, c.depth_m, c.water_column, c.needs_review, c.marked_complete,
         c.cover_photo_id,
         s.name_fr AS species_name,
         p.uri AS cover_uri,
         sp.name AS spot_name,
         l.type AS lure_type, l.brand AS lure_brand, l.model AS lure_model, l.color AS lure_color,
         l.length_cm AS lure_length, l.weight_g AS lure_weight
  FROM events e
  LEFT JOIN catches c ON c.event_id = e.id
  LEFT JOIN species s ON s.id = e.species_id
  LEFT JOIN photos p ON p.id = c.cover_photo_id
  LEFT JOIN spots sp ON sp.id = e.spot_id
  LEFT JOIN lures l ON l.id = e.lure_id
`;

export interface QuickEventInput {
  kind: EventKind;
  at: number;
  fix: Fix | null;
  speciesId: string | null;
  lureId: string | null;
  sessionId: string | null;
  spotId: string | null;
}

/** Écriture instantanée d'un événement (et de sa fiche prise). Une seule transaction. */
export async function insertQuickEvent(db: SQLiteDatabase, input: QuickEventInput): Promise<string> {
  const id = newId(input.at);
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO events (id, kind, occurred_at, tz, session_id, spot_id, lat, lon, acc_m, loc_status,
                           species_id, lure_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.kind,
      input.at,
      deviceTimeZone(),
      input.sessionId,
      input.spotId,
      input.fix?.lat ?? null,
      input.fix?.lon ?? null,
      input.fix?.accM ?? null,
      input.fix?.status ?? 'none',
      input.speciesId,
      input.lureId,
      now,
      now,
    );
    if (input.kind === 'catch') {
      await db.runAsync('INSERT INTO catches (event_id, needs_review) VALUES (?, 1)', id);
    }
  });
  return id;
}

export async function updateEventFix(db: SQLiteDatabase, id: string, fix: Fix): Promise<void> {
  await db.runAsync(
    'UPDATE events SET lat = ?, lon = ?, acc_m = ?, loc_status = ?, updated_at = ? WHERE id = ?',
    fix.lat,
    fix.lon,
    fix.accM,
    fix.status,
    Date.now(),
    id,
  );
}

export function getEvent(db: SQLiteDatabase, id: string): Promise<EventRow | null> {
  return db.getFirstAsync<EventRow>(`${SELECT_EVENT} WHERE e.id = ?`, id);
}

export function listEvents(
  db: SQLiteDatabase,
  {
    onlyNeedsReview = false,
    sessionId,
    limit = 500,
  }: { onlyNeedsReview?: boolean; sessionId?: string; limit?: number } = {},
): Promise<EventRow[]> {
  const where: string[] = ['e.deleted_at IS NULL'];
  const params: (string | number)[] = [];
  if (onlyNeedsReview) where.push('c.needs_review = 1');
  if (sessionId) {
    where.push('e.session_id = ?');
    params.push(sessionId);
  }
  return db.getAllAsync<EventRow>(
    `${SELECT_EVENT} WHERE ${where.join(' AND ')} ORDER BY e.occurred_at DESC LIMIT ?`,
    ...params,
    limit,
  );
}

/** Événements géolocalisés (pour la carte). */
export function listMappedEvents(db: SQLiteDatabase): Promise<EventRow[]> {
  return db.getAllAsync<EventRow>(
    `${SELECT_EVENT} WHERE e.deleted_at IS NULL AND e.kind = 'catch' AND e.lat IS NOT NULL ORDER BY e.occurred_at DESC LIMIT 2000`,
  );
}

/** Libellé du leurre d'un événement, ou null. */
export function eventLureLabel(e: EventRow): string | null {
  if (!e.lure_id || !e.lure_type) return null;
  return lureLabel({
    type: e.lure_type,
    brand: e.lure_brand,
    model: e.lure_model,
    color: e.lure_color,
    length_cm: e.lure_length,
    weight_g: e.lure_weight,
  });
}

export async function linkEvent(db: SQLiteDatabase, id: string, links: { spotId?: string | null; conditionsId?: string | null }): Promise<void> {
  if (links.spotId !== undefined) await db.runAsync('UPDATE events SET spot_id = ? WHERE id = ?', links.spotId, id);
  if (links.conditionsId !== undefined) await db.runAsync('UPDATE events SET conditions_id = ? WHERE id = ?', links.conditionsId, id);
}

export async function countNeedsReview(db: SQLiteDatabase): Promise<number> {
  const r = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM events e JOIN catches c ON c.event_id = e.id
     WHERE e.deleted_at IS NULL AND c.needs_review = 1`,
  );
  return r?.n ?? 0;
}

export async function todayCounts(db: SQLiteDatabase, since: number): Promise<Record<EventKind, number>> {
  const rows = await db.getAllAsync<{ kind: EventKind; n: number }>(
    'SELECT kind, COUNT(*) AS n FROM events WHERE deleted_at IS NULL AND occurred_at >= ? GROUP BY kind',
    since,
  );
  const out: Record<EventKind, number> = { catch: 0, strike: 0, follow: 0, lost: 0 };
  for (const r of rows) out[r.kind] = r.n;
  return out;
}

export interface EventPatch {
  kind?: EventKind;
  species_id?: string | null;
  lure_id?: string | null;
  spot_id?: string | null;
  notes?: string | null;
}

export interface CatchPatch {
  length_cm?: number | null;
  weight_g?: number | null;
  released?: number | null;
  depth_m?: number | null;
  water_column?: WaterColumn | null;
  marked_complete?: number;
  cover_photo_id?: string | null;
}

const EVENT_COLS = ['kind', 'species_id', 'lure_id', 'spot_id', 'notes'] as const;
const CATCH_COLS = ['length_cm', 'weight_g', 'released', 'depth_m', 'water_column', 'marked_complete', 'cover_photo_id'] as const;

/** Met à jour un événement + sa fiche prise, puis recalcule le badge « à compléter ». */
export async function updateEvent(db: SQLiteDatabase, id: string, ev: EventPatch, ca: CatchPatch = {}): Promise<void> {
  await db.withTransactionAsync(async () => {
    const evKeys = EVENT_COLS.filter((k) => k in ev);
    if (evKeys.length) {
      await db.runAsync(
        `UPDATE events SET ${evKeys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
        ...evKeys.map((k) => ev[k] ?? null),
        Date.now(),
        id,
      );
    }
    const current = await db.getFirstAsync<{ kind: EventKind }>('SELECT kind FROM events WHERE id = ?', id);
    if (current?.kind !== 'catch') return;
    await db.runAsync('INSERT OR IGNORE INTO catches (event_id) VALUES (?)', id);
    const caKeys = CATCH_COLS.filter((k) => k in ca);
    if (caKeys.length) {
      await db.runAsync(
        `UPDATE catches SET ${caKeys.map((k) => `${k} = ?`).join(', ')} WHERE event_id = ?`,
        ...caKeys.map((k) => ca[k] ?? null),
        id,
      );
    }
    const row = await db.getFirstAsync<{ species_id: string | null; length_cm: number | null; marked_complete: number }>(
      'SELECT e.species_id, c.length_cm, c.marked_complete FROM events e JOIN catches c ON c.event_id = e.id WHERE e.id = ?',
      id,
    );
    if (row) {
      const nr = needsReview({ speciesId: row.species_id, lengthCm: row.length_cm, markedComplete: row.marked_complete === 1 });
      await db.runAsync('UPDATE catches SET needs_review = ? WHERE event_id = ?', nr ? 1 : 0, id);
    }
  });
}

/** Suppression douce (restaurable depuis une sauvegarde). */
export async function softDeleteEvent(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('UPDATE events SET deleted_at = ?, updated_at = ? WHERE id = ?', Date.now(), Date.now(), id);
}

/** Annulation immédiate après un tap accidentel : suppression réelle. */
export async function hardDeleteEvent(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM catches WHERE event_id = ?', id);
    await db.runAsync('DELETE FROM events WHERE id = ?', id);
  });
}
