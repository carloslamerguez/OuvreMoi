export interface LatLon {
  lat: number;
  lon: number;
}

const EARTH_RADIUS_M = 6_371_008.8;
const rad = (d: number) => (d * Math.PI) / 180;

/** Distance orthodromique (haversine), en mètres. */
export function distanceM(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Le plus proche parmi des candidats, en option limité à leur rayon propre. */
export function nearest<T extends LatLon & { radiusM?: number }>(
  from: LatLon,
  candidates: readonly T[],
  { respectRadius = false }: { respectRadius?: boolean } = {},
): { item: T; distanceM: number } | null {
  let best: { item: T; distanceM: number } | null = null;
  for (const c of candidates) {
    const d = distanceM(from, c);
    if (respectRadius && c.radiusM != null && d > c.radiusM) continue;
    if (!best || d < best.distanceM) best = { item: c, distanceM: d };
  }
  return best;
}

/** Une position plus fraîche/précise doit-elle remplacer l'actuelle ? */
export function isBetterFix(
  current: { accM: number | null } | null,
  next: { accM: number | null },
): boolean {
  if (!current || current.accM == null) return true;
  if (next.accM == null) return false;
  return next.accM < current.accM;
}
