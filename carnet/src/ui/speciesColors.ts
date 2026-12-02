/** Couleur d'une espèce sur la carte (lisible sur Apple Plans, clair comme sombre). */
const COLORS: Record<string, string> = {
  pike: '#2E9E4F',
  brown_trout: '#C9772B',
  rainbow_trout: '#D9488A',
  perch: '#E0B400',
  zander: '#5A6CC9',
  black_bass: '#3C7D3A',
  chub: '#8E8E8E',
  wels: '#5B4636',
};
export const speciesColor = (id: string | null): string => (id && COLORS[id]) || '#38C6A8';
