/** Calculs de session : durées, temps par leurre, rendement. */

export const TECHNIQUES = ['bank', 'wading', 'float_tube', 'boat'] as const;
export type Technique = (typeof TECHNIQUES)[number];
export const TECHNIQUE_LABELS: Record<Technique, string> = {
  bank: 'Bord',
  wading: 'Wading',
  float_tube: 'Float tube',
  boat: 'Bateau',
};

export const HOUR = 3_600_000;
/** Une session éclair se ferme seule après 2 h sans événement. */
export const QUICK_SESSION_IDLE_MS = 2 * HOUR;
/** En dessous, un rendement « par heure » n'a pas de sens. */
export const MIN_EFFORT_MS = 10 * 60_000;

export interface LureChange {
  lureId: string | null;
  at: number;
}

/**
 * Temps passé avec chaque leurre entre start et end.
 * Avant le premier changement, le leurre est `initialLureId` (souvent null = inconnu).
 * Clé '' = aucun leurre / inconnu.
 */
export function lureDurations(
  changes: readonly LureChange[],
  start: number,
  end: number,
  initialLureId: string | null = null,
): Map<string, number> {
  const out = new Map<string, number>();
  if (end <= start) return out;
  const sorted = [...changes].filter((c) => c.at < end).sort((a, b) => a.at - b.at);
  let current = initialLureId;
  let from = start;
  const add = (id: string | null, ms: number) => {
    if (ms <= 0) return;
    const k = id ?? '';
    out.set(k, (out.get(k) ?? 0) + ms);
  };
  for (const c of sorted) {
    const at = Math.max(c.at, start);
    add(current, at - from);
    current = c.lureId;
    from = at;
  }
  add(current, end - from);
  return out;
}

/** Leurre actif à un instant donné. */
export function lureAt(changes: readonly LureChange[], at: number, initialLureId: string | null = null): string | null {
  let current = initialLureId;
  for (const c of [...changes].sort((a, b) => a.at - b.at)) {
    if (c.at > at) break;
    current = c.lureId;
  }
  return current;
}

export function perHour(count: number, ms: number): number | null {
  if (ms < MIN_EFFORT_MS) return null;
  return count / (ms / HOUR);
}

export function formatPerHour(v: number | null): string {
  if (v == null) return '—';
  return `${v.toFixed(v >= 10 ? 0 : 1).replace('.', ',')}/h`;
}

/** h:mm (ex. « 2:05 »), ou « 45 min » sous l'heure si `short`. */
export function formatDuration(ms: number, { short = false }: { short?: boolean } = {}): string {
  const totalMin = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (short && h === 0) return `${m} min`;
  return `${h}:${String(m).padStart(2, '0')}`;
}

/** Chrono h:mm:ss pour la session en cours. */
export function formatChrono(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function isQuickSessionStale(lastActivityAt: number, now: number): boolean {
  return now - lastActivityAt >= QUICK_SESSION_IDLE_MS;
}

/** Coéquipiers : stockés en JSON, saisis en chips. */
export function parseCompanions(json: string | null): string[] {
  if (!json) return [];
  try {
    const v: unknown = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : [];
  } catch {
    return [];
  }
}
