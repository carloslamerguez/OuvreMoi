/** Types et règles métier des événements de pêche. */

export const EVENT_KINDS = ['catch', 'strike', 'follow', 'lost'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const EVENT_LABELS: Record<EventKind, string> = {
  catch: 'Prise',
  strike: 'Touche',
  follow: 'Suivi',
  lost: 'Décroché',
};

export type WaterColumn = 'bottom' | 'midwater' | 'surface';
export const WATER_COLUMN_LABELS: Record<WaterColumn, string> = {
  bottom: 'Posé',
  midwater: 'Pleine eau',
  surface: 'Surface',
};

export type LocStatus = 'precise' | 'last_known' | 'none';

export interface CatchCompleteness {
  speciesId: string | null;
  lengthCm: number | null;
  /** L'utilisateur a validé la prise sans taille (« pas mesuré »). */
  markedComplete: boolean;
}

/** Badge « à compléter » : tant qu'il manque l'espèce ou la taille, sauf validation explicite. */
export function needsReview(c: CatchCompleteness): boolean {
  if (!c.speciesId) return true;
  if (c.markedComplete) return false;
  return c.lengthCm == null;
}

/** Bornes de saisie (cm, g, m) pour éviter les valeurs absurdes au stepper. */
export const LIMITS = {
  lengthCm: { min: 1, max: 250 },
  weightG: { min: 0, max: 60_000 },
  depthM: { min: 0, max: 80 },
} as const;

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Arrondit à un pas (ex. 0,5 m) sans erreurs flottantes visibles. */
export function roundToStep(v: number, step: number): number {
  return Math.round(Math.round(v / step) * step * 1000) / 1000;
}
