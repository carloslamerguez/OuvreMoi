/** Réglementation saisie à la main : contrôle d'une prise par rapport à la maille et à la saison. */

/** 'MM-JJ' valide ? */
export function isMonthDay(v: string | null): boolean {
  if (!v) return false;
  const m = /^(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const month = Number(m[1]);
  const day = Number(m[2]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

/** La date est-elle dans la saison [start, end] ? Gère les saisons à cheval sur l'année (ex. 05-01 → 01-31). */
export function inSeason(d: Date, start: string | null, end: string | null): boolean | null {
  if (!isMonthDay(start) || !isMonthDay(end)) return null;
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  const s = Number(start!.replace('-', ''));
  const e = Number(end!.replace('-', ''));
  return s <= e ? md >= s && md <= e : md >= s || md <= e;
}

export interface RuleCheck {
  undersize: boolean;
  oversize: boolean;
  closedSeason: boolean;
}

export function checkCatch(
  rule: { min_size_cm: number | null; max_size_cm: number | null; season_start: string | null; season_end: string | null },
  lengthCm: number | null,
  at: Date,
): RuleCheck {
  return {
    undersize: lengthCm != null && rule.min_size_cm != null && lengthCm < rule.min_size_cm,
    oversize: lengthCm != null && rule.max_size_cm != null && lengthCm > rule.max_size_cm,
    closedSeason: inSeason(at, rule.season_start, rule.season_end) === false,
  };
}
