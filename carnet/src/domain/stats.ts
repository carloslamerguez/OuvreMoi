/** Agrégats simples sur les prises (étape « stats » complète plus tard). */

export interface CatchFact {
  id: string;
  occurredAt: number;
  speciesId: string | null;
  speciesName: string | null;
  lengthCm: number | null;
  weightG: number | null;
  lureId: string | null;
  lureName: string | null;
  moonPhaseName: string | null;
  light: string | null;
}

export interface Bucket {
  key: string;
  label: string;
  count: number;
}

export function countBy<T>(items: readonly T[], key: (t: T) => string | null, label: (k: string, t: T) => string): Bucket[] {
  const m = new Map<string, Bucket>();
  for (const it of items) {
    const k = key(it);
    if (k == null) continue;
    const b = m.get(k) ?? { key: k, label: label(k, it), count: 0 };
    b.count++;
    m.set(k, b);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Histogramme 0–23 h (heure locale de l'appareil). */
export function byHour(items: readonly CatchFact[]): number[] {
  const h = new Array<number>(24).fill(0);
  for (const c of items) h[new Date(c.occurredAt).getHours()]!++;
  return h;
}

export function byMonth(items: readonly CatchFact[]): number[] {
  const m = new Array<number>(12).fill(0);
  for (const c of items) m[new Date(c.occurredAt).getMonth()]!++;
  return m;
}

/** Record de taille par espèce (à taille égale, le plus lourd puis le plus ancien). */
export function recordsBySpecies(items: readonly CatchFact[]): CatchFact[] {
  const best = new Map<string, CatchFact>();
  for (const c of items) {
    if (!c.speciesId || c.lengthCm == null) continue;
    const cur = best.get(c.speciesId);
    const better =
      !cur ||
      c.lengthCm > cur.lengthCm! ||
      (c.lengthCm === cur.lengthCm && (c.weightG ?? 0) > (cur.weightG ?? 0)) ||
      (c.lengthCm === cur.lengthCm && (c.weightG ?? 0) === (cur.weightG ?? 0) && c.occurredAt < cur.occurredAt);
    if (better) best.set(c.speciesId, c);
  }
  return [...best.values()].sort((a, b) => (b.lengthCm ?? 0) - (a.lengthCm ?? 0));
}

export function filterCatches(
  items: readonly CatchFact[],
  f: { speciesId?: string | null; minLengthCm?: number | null; since?: number | null },
): CatchFact[] {
  return items.filter(
    (c) =>
      (!f.speciesId || c.speciesId === f.speciesId) &&
      (f.minLengthCm == null || (c.lengthCm != null && c.lengthCm >= f.minLengthCm)) &&
      (f.since == null || c.occurredAt >= f.since),
  );
}
