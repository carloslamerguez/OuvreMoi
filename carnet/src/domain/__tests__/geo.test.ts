import { distanceM, isBetterFix, nearest } from '../geo';

describe('distanceM', () => {
  it('Laval → Château-Gontier ≈ 27 km', () => {
    const d = distanceM({ lat: 48.0706, lon: -0.7734 }, { lat: 47.8286, lon: -0.7028 });
    expect(d / 1000).toBeGreaterThan(26);
    expect(d / 1000).toBeLessThan(28);
  });
  it('vaut 0 pour un même point', () => {
    expect(distanceM({ lat: 59.3, lon: 18.1 }, { lat: 59.3, lon: 18.1 })).toBe(0);
  });
  it('1° de latitude ≈ 111 km', () => {
    expect(distanceM({ lat: 47, lon: 0 }, { lat: 48, lon: 0 })).toBeCloseTo(111_195, -2);
  });
});

describe('nearest', () => {
  const spots = [
    { id: 'a', lat: 48.07, lon: -0.77, radiusM: 500 },
    { id: 'b', lat: 48.08, lon: -0.77, radiusM: 2000 },
  ];
  it('trouve le plus proche', () => {
    expect(nearest({ lat: 48.071, lon: -0.77 }, spots)?.item.id).toBe('a');
  });
  it('respecte le rayon du spot', () => {
    const p = { lat: 48.0755, lon: -0.77 }; // ~610 m de a, ~500 m de b
    expect(nearest(p, spots, { respectRadius: true })?.item.id).toBe('b');
    expect(nearest({ lat: 49, lon: 0 }, spots, { respectRadius: true })).toBeNull();
  });
  it('liste vide → null', () => {
    expect(nearest({ lat: 0, lon: 0 }, [])).toBeNull();
  });
});

describe('isBetterFix', () => {
  it('remplace une absence de position', () => {
    expect(isBetterFix(null, { accM: 50 })).toBe(true);
    expect(isBetterFix({ accM: null }, { accM: 50 })).toBe(true);
  });
  it('garde la plus précise', () => {
    expect(isBetterFix({ accM: 30 }, { accM: 65 })).toBe(false);
    expect(isBetterFix({ accM: 65 }, { accM: 10 })).toBe(true);
  });
});

import { DEFAULT_REGION, projectToBox, regionFor } from '../geo';

describe('regionFor / projectToBox', () => {
  it('région par défaut sans point', () => {
    expect(regionFor([])).toBe(DEFAULT_REGION);
  });
  it('englobe les points avec marge, zoom minimal', () => {
    const r = regionFor([
      { lat: 48, lon: -1 },
      { lat: 48.2, lon: -0.6 },
    ]);
    expect(r.latitude).toBeCloseTo(48.1);
    expect(r.latitudeDelta).toBeCloseTo(0.3);
    expect(regionFor([{ lat: 48, lon: 0 }]).latitudeDelta).toBe(0.01);
  });
  it('le centre se projette au centre, le nord en haut', () => {
    const r = regionFor([{ lat: 48, lon: 0 }], { minDelta: 1 });
    expect(projectToBox({ lat: 48, lon: 0 }, r, 300, 200)).toEqual({ x: 150, y: 100 });
    expect(projectToBox({ lat: 48.2, lon: 0 }, r, 300, 200).y).toBeLessThan(100);
  });
});
