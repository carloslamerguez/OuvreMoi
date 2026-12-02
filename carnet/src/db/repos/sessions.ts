import type { SQLiteDatabase } from 'expo-sqlite';

import type { Technique } from '@/domain/session';
import { deviceTimeZone, newId } from '@/lib/id';

export interface SessionRow {
  id: string;
  started_at: number;
  ended_at: number | null;
  tz: string;
  spot_id: string | null;
  technique: Technique;
  target_species_id: string | null;
  companions: string | null;
  track_enabled: number;
  is_quick: number;
  notes: string | null;
  start_conditions_id: string | null;
  end_conditions_id: string | null;
  spot_name: string | null;
  target_name: string | null;
  catches: number;
  strikes: number;
  follows: number;
  losts: number;
  last_event_at: number | null;
}

const SELECT = `
  SELECT s.*, sp.name AS spot_name, sc.name_fr AS target_name,
    (SELECT COUNT(*) FROM events e WHERE e.session_id = s.id AND e.deleted_at IS NULL AND e.kind = 'catch') AS catches,
    (SELECT COUNT(*) FROM events e WHERE e.session_id = s.id AND e.deleted_at IS NULL AND e.kind = 'strike') AS strikes,
    (SELECT COUNT(*) FROM events e WHERE e.session_id = s.id AND e.deleted_at IS NULL AND e.kind = 'follow') AS follows,
    (SELECT COUNT(*) FROM events e WHERE e.session_id = s.id AND e.deleted_at IS NULL AND e.kind = 'lost') AS losts,
    (SELECT MAX(occurred_at) FROM events e WHERE e.session_id = s.id AND e.deleted_at IS NULL) AS last_event_at
  FROM sessions s
  LEFT JOIN spots sp ON sp.id = s.spot_id
  LEFT JOIN species sc ON sc.id = s.target_species_id
`;

export interface NewSession {
  startedAt: number;
  technique: Technique;
  spotId: string | null;
  targetSpeciesId: string | null;
  companions: string[];
  trackEnabled: boolean;
  isQuick: boolean;
  startConditionsId: string | null;
}

export async function insertSession(db: SQLiteDatabase, s: NewSession): Promise<string> {
  const id = newId(s.startedAt);
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO sessions (id, started_at, tz, spot_id, technique, target_species_id, companions, track_enabled,
       is_quick, start_conditions_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    s.startedAt,
    deviceTimeZone(),
    s.spotId,
    s.technique,
    s.targetSpeciesId,
    s.companions.length ? JSON.stringify(s.companions) : null,
    s.trackEnabled ? 1 : 0,
    s.isQuick ? 1 : 0,
    s.startConditionsId,
    now,
    now,
  );
  return id;
}

export function getSession(db: SQLiteDatabase, id: string): Promise<SessionRow | null> {
  return db.getFirstAsync<SessionRow>(`${SELECT} WHERE s.id = ?`, id);
}

export function getActiveSession(db: SQLiteDatabase): Promise<SessionRow | null> {
  return db.getFirstAsync<SessionRow>(`${SELECT} WHERE s.ended_at IS NULL AND s.deleted_at IS NULL ORDER BY s.started_at DESC LIMIT 1`);
}

export function listSessions(db: SQLiteDatabase, limit = 200): Promise<SessionRow[]> {
  return db.getAllAsync<SessionRow>(`${SELECT} WHERE s.deleted_at IS NULL ORDER BY s.started_at DESC LIMIT ?`, limit);
}

export async function endSession(db: SQLiteDatabase, id: string, endedAt: number, endConditionsId: string | null): Promise<void> {
  await db.runAsync(
    'UPDATE sessions SET ended_at = ?, end_conditions_id = ?, updated_at = ? WHERE id = ?',
    endedAt,
    endConditionsId,
    Date.now(),
    id,
  );
}

export async function updateSessionSpot(db: SQLiteDatabase, id: string, spotId: string | null): Promise<void> {
  await db.runAsync('UPDATE sessions SET spot_id = ?, updated_at = ? WHERE id = ?', spotId, Date.now(), id);
}

export async function deleteSession(db: SQLiteDatabase, id: string): Promise<void> {
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE sessions SET deleted_at = ?, ended_at = COALESCE(ended_at, ?), updated_at = ? WHERE id = ?', now, now, now, id);
    await db.runAsync('UPDATE events SET deleted_at = ?, updated_at = ? WHERE session_id = ? AND deleted_at IS NULL', now, now, id);
  });
}

export async function addLureChange(db: SQLiteDatabase, sessionId: string, lureId: string | null, at: number): Promise<void> {
  await db.runAsync('INSERT INTO lure_changes (id, session_id, lure_id, at) VALUES (?, ?, ?, ?)', newId(at), sessionId, lureId, at);
}

export interface LureChangeRow {
  id: string;
  lure_id: string | null;
  at: number;
}
export function listLureChanges(db: SQLiteDatabase, sessionId: string): Promise<LureChangeRow[]> {
  return db.getAllAsync<LureChangeRow>('SELECT id, lure_id, at FROM lure_changes WHERE session_id = ? ORDER BY at', sessionId);
}

export async function addTrackPoint(
  db: SQLiteDatabase,
  sessionId: string,
  p: { t: number; lat: number; lon: number; accM: number | null; speed: number | null },
): Promise<void> {
  await db.runAsync(
    'INSERT OR IGNORE INTO track_points (session_id, t, lat, lon, acc_m, speed_ms) VALUES (?, ?, ?, ?, ?, ?)',
    sessionId,
    p.t,
    p.lat,
    p.lon,
    p.accM,
    p.speed,
  );
}

export function listTrack(db: SQLiteDatabase, sessionId: string): Promise<{ t: number; lat: number; lon: number }[]> {
  return db.getAllAsync('SELECT t, lat, lon FROM track_points WHERE session_id = ? ORDER BY t', sessionId);
}

/** Coéquipiers déjà utilisés, du plus fréquent au moins fréquent. */
export async function knownCompanions(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ companions: string }>('SELECT companions FROM sessions WHERE companions IS NOT NULL');
  const freq = new Map<string, number>();
  for (const r of rows) {
    try {
      for (const c of JSON.parse(r.companions) as string[]) freq.set(c, (freq.get(c) ?? 0) + 1);
    } catch {
      // ignore
    }
  }
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}
