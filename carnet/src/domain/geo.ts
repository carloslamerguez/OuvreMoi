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

export interface Region {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

/** France métropolitaine entière, quand il n'y a encore rien à montrer. */
export const DEFAULT_REGION: Region = { latitude: 46.6, longitude: 2.4, latitudeDelta: 9, longitudeDelta: 9 };

/** Cadre englobant des points, avec une marge et un zoom minimal (~1 km). */
export function regionFor(points: readonly LatLon[], { padding = 0.25, minDelta = 0.01 } = {}): Region {
  if (!points.length) return DEFAULT_REGION;
  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  for (const p of points) {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLon = Math.min(minLon, p.lon);
    maxLon = Math.max(maxLon, p.lon);
  }
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max(minDelta, (maxLat - minLat) * (1 + 2 * padding)),
    longitudeDelta: Math.max(minDelta, (maxLon - minLon) * (1 + 2 * padding)),
  };
}

/** Projection simple (équirectangulaire corrigée de la latitude) d'un point dans une boîte w×h. */
export function projectToBox(p: LatLon, r: Region, w: number, h: number): { x: number; y: number } {
  const k = Math.cos((r.latitude * Math.PI) / 180);
  const spanX = r.longitudeDelta * k;
  const spanY = r.latitudeDelta;
  const scale = Math.min(w / spanX, h / spanY);
  return {
    x: w / 2 + (p.lon - r.longitude) * k * scale,
    y: h / 2 - (p.lat - r.latitude) * scale,
  };
}
