import { clamp, needsReview, roundToStep } from '../events';

describe('needsReview', () => {
  it('à compléter sans espèce, même validée', () => {
    expect(needsReview({ speciesId: null, lengthCm: 80, markedComplete: true })).toBe(true);
  });
  it('à compléter sans taille', () => {
    expect(needsReview({ speciesId: 'pike', lengthCm: null, markedComplete: false })).toBe(true);
  });
  it('complète avec espèce + taille', () => {
    expect(needsReview({ speciesId: 'pike', lengthCm: 82, markedComplete: false })).toBe(false);
  });
  it('complète si « pas mesuré »', () => {
    expect(needsReview({ speciesId: 'perch', lengthCm: null, markedComplete: true })).toBe(false);
  });
});

describe('steppers', () => {
  it('clamp', () => {
    expect(clamp(-3, 0, 80)).toBe(0);
    expect(clamp(300, 1, 250)).toBe(250);
  });
  it('roundToStep sans bruit flottant', () => {
    expect(roundToStep(0.1 + 0.2 + 0.5, 0.5)).toBe(1);
    expect(roundToStep(4.26, 0.5)).toBe(4.5);
  });
});
