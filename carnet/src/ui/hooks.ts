import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { useDb } from '@/db/DbProvider';
import { getLure, type LureRow } from '@/db/repos/lures';
import { getActiveSession, type SessionRow } from '@/db/repos/sessions';
import { astroAt, type AstroSnapshot } from '@/domain/astro';
import { solunarAround, solunarAt, type SolunarState } from '@/domain/solunar';
import { referencePosition } from '@/services/session';
import { useApp } from '@/state/app';

export function useNow(intervalMs = 15_000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Recharge à chaque retour sur l'écran et à chaque écriture en base. */
export function useLoad<T>(load: () => Promise<T>, initial: T): [T, () => void] {
  const [value, setValue] = useState<T>(initial);
  const dataVersion = useApp((s) => s.dataVersion);
  const run = useCallback(() => {
    load().then(setValue).catch(() => {});
  }, [load]);
  useFocusEffect(run);
  useEffect(run, [dataVersion, run]);
  return [value, run];
}

export function useActiveSession(): SessionRow | null {
  const db = useDb();
  const load = useCallback(() => getActiveSession(db), [db]);
  return useLoad(load, null)[0];
}

export function useActiveLure(): LureRow | null {
  const db = useDb();
  const id = useApp((s) => s.activeLureId);
  const load = useCallback(() => (id ? getLure(db, id) : Promise.resolve(null)), [db, id]);
  return useLoad(load, null)[0];
}

export interface SkyNow {
  astro: AstroSnapshot;
  solunar: SolunarState;
  source: 'gps' | 'spot';
}

/** Soleil, lune et solunaire « maintenant », à la position de référence. */
export function useSky(): SkyNow | null {
  const db = useDb();
  const now = useNow(60_000);
  const [sky, setSky] = useState<SkyNow | null>(null);
  const dataVersion = useApp((s) => s.dataVersion);
  useEffect(() => {
    let cancelled = false;
    referencePosition(db)
      .then((pos) => {
        if (cancelled) return;
        if (!pos) return setSky(null);
        setSky({
          astro: astroAt(new Date(now), pos.lat, pos.lon),
          solunar: solunarAt(now, solunarAround(now, pos.lat, pos.lon)),
          source: pos.source,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [db, now, dataVersion]);
  return sky;
}
