import * as Haptics from 'expo-haptics';
import type { SQLiteDatabase } from 'expo-sqlite';

import { insertQuickEvent, updateEventFix } from '@/db/repos/events';
import type { EventKind } from '@/domain/events';
import { isBetterFix } from '@/domain/geo';

import { preciseFix, quickFix } from './location';

/**
 * 1 tap = 1 ligne en base, immédiatement. Le GPS précis arrive ensuite, sans bloquer.
 * (Étape 3 : on ajoutera ici l'instantané de conditions + la file de rattrapage.)
 */
export async function recordQuickEvent(
  db: SQLiteDatabase,
  kind: EventKind,
  opts: { speciesId: string | null; lureId?: string | null; sessionId?: string | null },
): Promise<string> {
  const at = Date.now();
  Haptics.notificationAsync(
    kind === 'catch' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
  ).catch(() => {});
  const fix = await quickFix();
  const id = await insertQuickEvent(db, {
    kind,
    at,
    fix,
    speciesId: opts.speciesId,
    lureId: opts.lureId ?? null,
    sessionId: opts.sessionId ?? null,
  });
  void refineLater(db, id, fix);
  return id;
}

async function refineLater(db: SQLiteDatabase, id: string, current: { accM: number | null } | null) {
  const better = await preciseFix();
  if (better && isBetterFix(current, better)) {
    await updateEventFix(db, id, better).catch(() => {});
  }
}
