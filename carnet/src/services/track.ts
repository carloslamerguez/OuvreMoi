import * as Location from 'expo-location';
import type { SQLiteDatabase } from 'expo-sqlite';

import { addTrackPoint } from '@/db/repos/sessions';

/**
 * Trace GPS au PREMIER PLAN uniquement (Expo Go) : un point tous les 25 m au plus,
 * précision « équilibrée » pour ménager la batterie. S'arrête si l'appli passe en arrière-plan (iOS).
 */
let sub: Location.LocationSubscription | null = null;
let currentSession: string | null = null;

export async function startTrack(db: SQLiteDatabase, sessionId: string): Promise<boolean> {
  if (sub && currentSession === sessionId) return true;
  stopTrack();
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return false;
    currentSession = sessionId;
    sub = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: 25, timeInterval: 20_000 },
      (p) => {
        void addTrackPoint(db, sessionId, {
          t: p.timestamp,
          lat: p.coords.latitude,
          lon: p.coords.longitude,
          accM: p.coords.accuracy ?? null,
          speed: p.coords.speed ?? null,
        }).catch(() => {});
      },
    );
    return true;
  } catch {
    return false;
  }
}

export function stopTrack(): void {
  sub?.remove();
  sub = null;
  currentSession = null;
}
