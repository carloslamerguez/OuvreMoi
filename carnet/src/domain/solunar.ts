/**
 * Périodes solunaires (méthode de J. A. Knight), calculées à partir de la hauteur de la lune :
 * - MAJEURES : transit supérieur et inférieur de la lune, ±60 min ;
 * - MINEURES : lever et coucher de la lune, ±30 min.
 * Aucune efficacité n'est présumée : c'est une variable parmi d'autres, testée sur TES données.
 */
import * as SunCalc from 'suncalc';

export type SolunarKind = 'major' | 'minor';
export interface SolunarPeriod {
  kind: SolunarKind;
  event: 'upper_transit' | 'lower_transit' | 'moonrise' | 'moonset';
  peak: number;
  start: number;
  end: number;
}

export const MAJOR_HALF_MS = 60 * 60_000;
export const MINOR_HALF_MS = 30 * 60_000;
const STEP_MS = 5 * 60_000;
const DEG = 180 / Math.PI;
/** Hauteur apparente du centre de la lune à son lever (réfraction + parallaxe, ≈ +0,13°). */
const MOON_HORIZON_DEG = 0.133;

export type AltitudeFn = (t: number) => number;

export const moonAltitudeFn =
  (lat: number, lon: number): AltitudeFn =>
  (t) =>
    SunCalc.getMoonPosition(new Date(t), lat, lon).altitude * DEG;

/** Sommet de la parabole passant par 3 points équidistants (affinage sous le pas d'échantillonnage). */
function refineExtremum(t1: number, y0: number, y1: number, y2: number, step: number): number {
  const denom = y0 - 2 * y1 + y2;
  if (denom === 0) return t1;
  const offset = (0.5 * (y0 - y2)) / denom;
  return t1 + Math.max(-1, Math.min(1, offset)) * step;
}

/** Périodes dont le pic tombe dans [from, to). Fonction d'altitude injectable pour les tests. */
export function solunarPeriods(from: number, to: number, altitude: AltitudeFn): SolunarPeriod[] {
  const out: SolunarPeriod[] = [];
  const t0 = from - STEP_MS;
  const n = Math.ceil((to - t0) / STEP_MS) + 1;
  const ts: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + i * STEP_MS;
    ts.push(t);
    ys.push(altitude(t));
  }
  const push = (kind: SolunarKind, event: SolunarPeriod['event'], peak: number) => {
    if (peak < from || peak >= to) return;
    const half = kind === 'major' ? MAJOR_HALF_MS : MINOR_HALF_MS;
    out.push({ kind, event, peak: Math.round(peak), start: Math.round(peak - half), end: Math.round(peak + half) });
  };
  for (let i = 1; i < ts.length - 1; i++) {
    const y0 = ys[i - 1]!;
    const y1 = ys[i]!;
    const y2 = ys[i + 1]!;
    if (y1 > y0 && y1 >= y2) push('major', 'upper_transit', refineExtremum(ts[i]!, y0, y1, y2, STEP_MS));
    if (y1 < y0 && y1 <= y2) push('major', 'lower_transit', refineExtremum(ts[i]!, y0, y1, y2, STEP_MS));
  }
  for (let i = 0; i < ts.length - 1; i++) {
    const a = ys[i]! - MOON_HORIZON_DEG;
    const b = ys[i + 1]! - MOON_HORIZON_DEG;
    if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) {
      const tCross = ts[i]! + (a / (a - b)) * STEP_MS;
      push('minor', a < 0 ? 'moonrise' : 'moonset', tCross);
    }
  }
  return out.sort((x, y) => x.peak - y.peak);
}

export interface SolunarState {
  kind: SolunarKind | 'none';
  /** Minutes jusqu'au pic le plus proche (négatif = pic passé). */
  minutesToPeak: number | null;
  next: SolunarPeriod | null;
}

/** État à l'instant t : dans une période majeure / mineure / aucune, et prochaine période. */
export function solunarAt(t: number, periods: readonly SolunarPeriod[]): SolunarState {
  let inside: SolunarPeriod | null = null;
  let nearest: SolunarPeriod | null = null;
  let next: SolunarPeriod | null = null;
  for (const p of periods) {
    if (t >= p.start && t <= p.end && (!inside || (inside.kind === 'minor' && p.kind === 'major'))) inside = p;
    if (!nearest || Math.abs(p.peak - t) < Math.abs(nearest.peak - t)) nearest = p;
    if (p.start > t && (!next || p.start < next.start)) next = p;
  }
  const ref = inside ?? nearest;
  return {
    kind: inside?.kind ?? 'none',
    minutesToPeak: ref ? Math.round((ref.peak - t) / 60_000) : null,
    next,
  };
}

/** Périodes de t−36 h à t+36 h, de quoi couvrir « aujourd'hui » et « la prochaine ». */
export function solunarAround(t: number, lat: number, lon: number): SolunarPeriod[] {
  return solunarPeriods(t - 36 * 3_600_000, t + 36 * 3_600_000, moonAltitudeFn(lat, lon));
}
