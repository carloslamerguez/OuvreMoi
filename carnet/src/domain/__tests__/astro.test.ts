import { astroAt, classifyLight, moonPhaseName } from '../astro';

const LAVAL = { lat: 48.0706, lon: -0.7734 };

describe('luminosité', () => {
  it('classe selon la hauteur du soleil', () => {
    expect(classifyLight(-12, true)).toBe('night');
    expect(classifyLight(-3, true)).toBe('dawn');
    expect(classifyLight(4, false)).toBe('dusk');
    expect(classifyLight(30, true)).toBe('day');
  });
});

describe('phase de lune', () => {
  it('nomme les phases', () => {
    expect(moonPhaseName(0)).toBe('new');
    expect(moonPhaseName(0.99)).toBe('new');
    expect(moonPhaseName(0.25)).toBe('first_quarter');
    expect(moonPhaseName(0.5)).toBe('full');
    expect(moonPhaseName(0.6)).toBe('waning_gibbous');
    expect(moonPhaseName(0.9)).toBe('waning_crescent');
  });
});

describe('astroAt (Laval)', () => {
  it('lever du soleil le 2 déc. 2026 vers 08:38 heure de Paris', () => {
    const a = astroAt(new Date('2026-12-02T12:00:00Z'), LAVAL.lat, LAVAL.lon);
    const sunriseUtcMin = new Date(a.sunrise!).getUTCHours() * 60 + new Date(a.sunrise!).getUTCMinutes();
    expect(sunriseUtcMin).toBeGreaterThan(7 * 60 + 25);
    expect(sunriseUtcMin).toBeLessThan(7 * 60 + 55);
    expect(a.light).toBe('day');
    expect(a.civilDawn!).toBeLessThan(a.sunrise!);
  });
  it('nuit à minuit, aube juste avant le lever', () => {
    expect(astroAt(new Date('2026-12-02T23:30:00Z'), LAVAL.lat, LAVAL.lon).light).toBe('night');
    const a = astroAt(new Date('2026-12-02T12:00:00Z'), LAVAL.lat, LAVAL.lon);
    expect(astroAt(new Date(a.sunrise! - 10 * 60_000), LAVAL.lat, LAVAL.lon).light).toBe('dawn');
  });
  it('pleine lune connue : 24 déc. 2026 (illumination > 95 %)', () => {
    const a = astroAt(new Date('2026-12-24T01:28:00Z'), LAVAL.lat, LAVAL.lon);
    expect(a.moonPhaseName).toBe('full');
    expect(a.moonIllum).toBeGreaterThan(0.95);
  });
});
