import * as Haptics from 'expo-haptics';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getEvent, insertQuickEvent, linkEvent, updateEventFix, type Fix } from '@/db/repos/events';
import { getSession } from '@/db/repos/sessions';
import { findSpotFor } from '@/db/repos/spots';
import type { EventKind } from '@/domain/events';
import { isBetterFix } from '@/domain/geo';

import { snapshotConditions } from './conditions';
import { preciseFix, quickFix } from './location';
import { sessionForEvent, spotPosition } from './session';

/**
 * 1 tap = 1 ligne en base, immédiatement (position déjà connue, session en cours ou session éclair).
 * Ensuite, sans bloquer : GPS précis, spot le plus proche, instantané de conditions.
 */
export async function recordQuickEvent(
  db: SQLiteDatabase,
  kind: EventKind,
  opts: { speciesId: string | null; lureId: string | null },
): Promise<string> {
  const at = Date.now();
  Haptics.notificationAsync(
    kind === 'catch' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
  ).catch(() => {});
  const fix = await quickFix();
  const sessionId = await sessionForEvent(db, fix);
  const session = await getSession(db, sessionId);
  const id = await insertQuickEvent(db, {
    kind,
    at,
    fix,
    speciesId: opts.speciesId,
    lureId: opts.lureId,
    sessionId,
    spotId: session?.spot_id ?? null,
  });
  void enrichLater(db, id, at, fix, session?.spot_id ?? null);
  return id;
}

async function enrichLater(db: SQLiteDatabase, id: string, at: number, first: Fix | null, sessionSpot: string | null) {
  try {
    let fix = first;
    const better = await preciseFix();
    if (better && isBetterFix(first, better)) {
      await updateEventFix(db, id, better);
      fix = better;
    }
    if (!(await getEvent(db, id))) return; // annulé entre-temps
    if (fix && !sessionSpot) {
      const spot = await findSpotFor(db, fix.lat, fix.lon);
      if (spot) await linkEvent(db, id, { spotId: spot.id });
    }
    const pos = fix ?? (await spotPosition(db, sessionSpot));
    const conditionsId = await snapshotConditions(db, 'catch', at, pos);
    await linkEvent(db, id, { conditionsId });
  } catch {
    // l'enrichissement ne doit jamais faire échouer la saisie
  }
}
