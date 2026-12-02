export const LURE_TYPES = [
  'soft_jighead', 'soft_texas', 'swimbait', 'jig', 'spoon', 'spinner', 'crankbait', 'jerkbait',
  'minnow', 'topwater', 'spinnerbait', 'chatterbait', 'blade', 'fly', 'other',
] as const;
export type LureType = (typeof LURE_TYPES)[number];

export const LURE_TYPE_LABELS: Record<LureType, string> = {
  soft_jighead: 'Souple + tête',
  soft_texas: 'Souple texan',
  swimbait: 'Swimbait',
  jig: 'Jig',
  spoon: 'Cuillère ondulante',
  spinner: 'Cuillère tournante',
  crankbait: 'Crankbait',
  jerkbait: 'Jerkbait',
  minnow: 'Poisson nageur',
  topwater: 'Surface',
  spinnerbait: 'Spinnerbait',
  chatterbait: 'Chatterbait',
  blade: 'Lame vibrante',
  fly: 'Mouche',
  other: 'Autre',
};

export interface LureLike {
  type: LureType;
  brand: string | null;
  model: string | null;
  color: string | null;
  length_cm: number | null;
  weight_g: number | null;
}

const num = (v: number) => String(v).replace('.', ',');

/** « Shad 12 cm perch » : modèle (ou type), taille, couleur. Le poids n'apparaît que sans taille. */
export function lureLabel(l: LureLike): string {
  const parts = [l.model?.trim() || LURE_TYPE_LABELS[l.type]];
  if (l.length_cm != null) parts.push(`${num(l.length_cm)} cm`);
  else if (l.weight_g != null) parts.push(`${num(l.weight_g)} g`);
  if (l.color?.trim()) parts.push(l.color.trim());
  return parts.join(' ');
}

export function lureSubtitle(l: LureLike): string {
  return [l.brand?.trim(), LURE_TYPE_LABELS[l.type], l.weight_g != null ? `${num(l.weight_g)} g` : null]
    .filter(Boolean)
    .join(' · ');
}
