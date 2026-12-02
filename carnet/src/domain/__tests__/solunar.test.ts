import { MAJOR_HALF_MS, moonAltitudeFn, solunarAt, solunarPeriods, type SolunarPeriod } from '../solunar';

const LAVAL = moonAltitudeFn(48.0706, -0.7734);
const DAY = 86_400_000;
const from = Date.UTC(2026, 11, 2, 0, 0);

describe('solunarPeriods (Laval, 2–4 déc. 2026)', () => {
  const ps = solunarPeriods(from, from + 3 * DAY, LAVAL);
  const upper = ps.filter((p) => p.event === 'upper_transit');
  const lower = ps.filter((p) => p.event === 'lower_transit');

  it('un transit supérieur par jour lunaire (~24 h 50)', () => {
    expect(upper.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < upper.length; i++) {
      const gapMin = (upper[i]!.peak - upper[i - 1]!.peak) / 60_000;
      expect(gapMin).toBeGreaterThan(24 * 60 + 20);
      expect(gapMin).toBeLessThan(25 * 60 + 20);
    }
  });
  it('transits inférieurs à mi-chemin (~12 h 25 après)', () => {
    const gap = (lower.find((l) => l.peak > upper[0]!.peak)!.peak - upper[0]!.peak) / 3_600_000;
    expect(gap).toBeGreaterThan(11.5);
    expect(gap).toBeLessThan(13.5);
  });
  it('le transit supérieur est bien le point le plus haut', () => {
    const p = upper[0]!.peak;
    expect(LAVAL(p)).toBeGreaterThan(LAVAL(p - 30 * 60_000));
    expect(LAVAL(p)).toBeGreaterThan(LAVAL(p + 30 * 60_000));
  });
  it('lever et coucher : des mineures de ±30 min, autour de l’horizon', () => {
    const minors = ps.filter((p) => p.kind === 'minor');
    expect(minors.length).toBeGreaterThanOrEqual(4);
    for (const m of minors) {
      expect(m.end - m.start).toBe(60 * 60_000);
      expect(Math.abs(LAVAL(m.peak))).toBeLessThan(1);
    }
  });
  it('majeures de ±60 min, triées', () => {
    for (const p of ps.filter((x) => x.kind === 'major')) expect(p.end - p.peak).toBe(MAJOR_HALF_MS);
    for (let i = 1; i < ps.length; i++) expect(ps[i]!.peak).toBeGreaterThanOrEqual(ps[i - 1]!.peak);
  });
});

describe('solunarPeriods (courbe synthétique)', () => {
  it('trouve le pic d’une sinusoïde entre deux échantillons', () => {
    const peakAt = from + 6 * 3_600_000 + 2 * 60_000; // pas un multiple de 5 min
    const alt = (t: number) => 40 * Math.cos(((t - peakAt) / (24.84 * 3_600_000)) * 2 * Math.PI);
    const upper = solunarPeriods(from, from + DAY, alt).find((p) => p.event === 'upper_transit')!;
    expect(Math.abs(upper.peak - peakAt)).toBeLessThan(60_000);
  });
});

describe('solunarAt', () => {
  const H = 3_600_000;
  const periods: SolunarPeriod[] = [
    { kind: 'minor', event: 'moonrise', peak: 10 * H, start: 9.5 * H, end: 10.5 * H },
    { kind: 'major', event: 'upper_transit', peak: 10.25 * H, start: 9.25 * H, end: 11.25 * H },
    { kind: 'minor', event: 'moonset', peak: 20 * H, start: 19.5 * H, end: 20.5 * H },
  ];
  it('la majeure l’emporte sur une mineure qui chevauche', () => {
    expect(solunarAt(10 * H, periods).kind).toBe('major');
  });
  it('hors période : distance au pic le plus proche et prochaine période', () => {
    const s = solunarAt(15 * H, periods);
    expect(s.kind).toBe('none');
    expect(s.minutesToPeak).toBe(-285);
    expect(s.next?.event).toBe('moonset');
  });
});
