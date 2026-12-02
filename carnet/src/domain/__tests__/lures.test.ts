import { lureLabel, lureSubtitle } from '../lures';

const base = { type: 'soft_jighead' as const, brand: null, model: null, color: null, length_cm: null, weight_g: null };

describe('lureLabel', () => {
  it('modèle + taille + couleur', () => {
    expect(lureLabel({ ...base, model: 'Shad', length_cm: 12, color: 'perch' })).toBe('Shad 12 cm perch');
  });
  it('type par défaut, poids si pas de taille', () => {
    expect(lureLabel({ ...base, type: 'spoon', weight_g: 3.5 })).toBe('Cuillère ondulante 3,5 g');
  });
  it('sous-titre', () => {
    expect(lureSubtitle({ ...base, brand: 'Fox Rage', weight_g: 10 })).toBe('Fox Rage · Souple + tête · 10 g');
  });
});
