import * as Location from 'expo-location';

import type { Fix } from '@/db/repos/events';

let permission: boolean | null = null;

export async function ensureLocationPermission(): Promise<boolean> {
  if (permission) return true;
  try {
    const cur = await Location.getForegroundPermissionsAsync();
    if (cur.granted) return (permission = true);
    if (!cur.canAskAgain) return (permission = false);
    const req = await Location.requestForegroundPermissionsAsync();
    return (permission = req.granted);
  } catch {
    return (permission = false);
  }
}

/** Position immédiate (cache iOS, < 10 min). Ne bloque jamais : null si rien. */
export async function quickFix(): Promise<Fix | null> {
  if (!permission) return null;
  try {
    const p = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000, requiredAccuracy: 500 });
    if (!p) return null;
    return { lat: p.coords.latitude, lon: p.coords.longitude, accM: p.coords.accuracy ?? null, status: 'last_known' };
  } catch {
    return null;
  }
}

/** Position fraîche (quelques secondes), abandonnée au-delà du délai. */
export async function preciseFix(timeoutMs = 20_000): Promise<Fix | null> {
  if (!permission) return null;
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  const fix = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
    .then((p): Fix => ({
      lat: p.coords.latitude,
      lon: p.coords.longitude,
      accM: p.coords.accuracy ?? null,
      status: 'precise',
    }))
    .catch(() => null);
  return Promise.race([fix, timeout]);
}
