import type { SQLiteDatabase } from 'expo-sqlite';

import { findSpotFor, listSpots } from '@/db/repos/spots';
import { addLureChange, endSession, getActiveSession, getSession, insertSession } from '@/db/repos/sessions';
import { getSetting, setSetting } from '@/db/repos/settings';
import { isQuickSessionStale, type Technique } from '@/domain/session';
import { useApp } from '@/state/app';

import { snapshotConditions } from './conditions';
import { quickFix } from './location';
import { startTrack, stopTrack } from './track';

export interface StartOptions {
  spotId: string | null;
  technique: Technique;
  targetSpeciesId: string | null;
  companions: string[];
  trackEnabled: boolean;
  lureId: string | null;
}

export async function startSession(db: SQLiteDatabase, o: StartOptions, isQuick = false): Promise<string> {
  const at = Date.now();
  const fix = await quickFix();
  const pos = fix ?? (await spotPosition(db, o.spotId));
  const startConditionsId = await snapshotConditions(db, 'session_start', at, pos);
  const id = await insertSession(db, {
    startedAt: at,
    technique: o.technique,
    spotId: o.spotId,
    targetSpeciesId: o.targetSpeciesId,
    companions: o.companions,
    trackEnabled: o.trackEnabled,
    isQuick,
    startConditionsId,
  });
  await addLureChange(db, id, o.lureId, at);
  await setSetting(db, 'last_technique', o.technique);
  const app = useApp.getState();
  app.setActiveSession(id);
  if (o.targetSpeciesId) {
    app.setCurrentSpecies(o.targetSpeciesId);
    await setSetting(db, 'current_species_id', o.targetSpeciesId);
  }
  if (o.trackEnabled) void startTrack(db, id);
  app.bump();
  return id;
}

export async function stopSession(db: SQLiteDatabase, id: string, endedAt: number = Date.now()): Promise<void> {
  const fix = await quickFix();
  const session = await getSession(db, id);
  const pos = fix ?? (await spotPosition(db, session?.spot_id ?? null));
  const endConditionsId = await snapshotConditions(db, 'session_end', endedAt, pos);
  await endSession(db, id, endedAt, endConditionsId);
  stopTrack();
  const app = useApp.getState();
  if (app.activeSessionId === id) app.setActiveSession(null);
  app.bump();
}

/** Session à laquelle rattacher un événement : la session en cours, sinon une « session éclair ». */
export async function sessionForEvent(db: SQLiteDatabase, fix: { lat: number; lon: number } | null): Promise<string> {
  const active = await getActiveSession(db);
  if (active) return active.id;
  const spot = fix ? await findSpotFor(db, fix.lat, fix.lon) : null;
  const app = useApp.getState();
  return startSession(
    db,
    {
      spotId: spot?.id ?? null,
      technique: await getSetting<Technique>(db, 'last_technique', 'bank'),
      targetSpeciesId: app.currentSpeciesId,
      companions: [],
      trackEnabled: false,
      lureId: app.activeLureId,
    },
    true,
  );
}

/** Ferme une session éclair restée sans activité 2 h ; reprend la trace d'une session normale. */
export async function restoreSessionState(db: SQLiteDatabase, now: number = Date.now()): Promise<void> {
  const active = await getActiveSession(db);
  const app = useApp.getState();
  if (!active) {
    if (app.activeSessionId) app.setActiveSession(null);
    return;
  }
  const last = active.last_event_at ?? active.started_at;
  if (active.is_quick && isQuickSessionStale(last, now)) {
    await stopSession(db, active.id, last);
    return;
  }
  if (app.activeSessionId !== active.id) app.setActiveSession(active.id);
  if (active.track_enabled) void startTrack(db, active.id);
}

/** Après « Annuler » : supprime la session éclair créée par ce tap si elle est restée vide. */
export async function dropEmptyQuickSession(db: SQLiteDatabase): Promise<void> {
  const active = await getActiveSession(db);
  if (!active || !active.is_quick || active.last_event_at != null) return;
  await db.runAsync('DELETE FROM lure_changes WHERE session_id = ?', active.id);
  await db.runAsync('DELETE FROM sessions WHERE id = ?', active.id);
  useApp.getState().setActiveSession(null);
}

/** Change le leurre actif : mémorisé, et historisé dans la session en cours. */
export async function changeLure(db: SQLiteDatabase, lureId: string | null): Promise<void> {
  const app = useApp.getState();
  app.setActiveLure(lureId);
  await setSetting(db, 'active_lure_id', lureId);
  const active = await getActiveSession(db);
  if (active) await addLureChange(db, active.id, lureId, Date.now());
  app.bump();
}

export async function spotPosition(db: SQLiteDatabase, spotId: string | null): Promise<{ lat: number; lon: number } | null> {
  if (!spotId) return null;
  const s = (await listSpots(db)).find((x) => x.id === spotId);
  return s ? { lat: s.lat, lon: s.lon } : null;
}

/** Position de référence pour l'affichage soleil/lune : GPS, sinon spot de la session, sinon dernier spot. */
export async function referencePosition(db: SQLiteDatabase): Promise<{ lat: number; lon: number; source: 'gps' | 'spot' } | null> {
  const fix = await quickFix();
  if (fix) return { lat: fix.lat, lon: fix.lon, source: 'gps' };
  const active = await getActiveSession(db);
  const p = await spotPosition(db, active?.spot_id ?? null);
  if (p) return { ...p, source: 'spot' };
  const spots = await listSpots(db);
  return spots[0] ? { lat: spots[0].lat, lon: spots[0].lon, source: 'spot' } : null;
}
