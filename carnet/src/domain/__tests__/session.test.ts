import {
  formatChrono, formatDuration, formatPerHour, HOUR, isQuickSessionStale, lureAt, lureDurations, parseCompanions, perHour,
} from '../session';

const T0 = Date.UTC(2026, 5, 1, 6, 0);
const min = 60_000;

describe('lureDurations', () => {
  it('découpe la session par leurre', () => {
    const d = lureDurations(
      [
        { lureId: 'shad', at: T0 },
        { lureId: 'jerk', at: T0 + 50 * min },
        { lureId: 'shad', at: T0 + 80 * min },
      ],
      T0,
      T0 + 120 * min,
    );
    expect(d.get('shad')).toBe(90 * min);
    expect(d.get('jerk')).toBe(30 * min);
    expect(d.has('')).toBe(false);
  });
  it('compte le temps avant le 1er changement en « inconnu »', () => {
    const d = lureDurations([{ lureId: 'a', at: T0 + 10 * min }], T0, T0 + 30 * min);
    expect(d.get('')).toBe(10 * min);
    expect(d.get('a')).toBe(20 * min);
  });
  it('ignore les changements après la fin et ramène ceux d’avant le début', () => {
    const d = lureDurations(
      [
        { lureId: 'a', at: T0 - 5 * min },
        { lureId: 'b', at: T0 + 99 * min },
      ],
      T0,
      T0 + 60 * min,
    );
    expect(d.get('a')).toBe(60 * min);
    expect(d.has('b')).toBe(false);
  });
  it('session vide', () => {
    expect(lureDurations([], T0, T0).size).toBe(0);
  });
});

describe('lureAt', () => {
  const ch = [
    { lureId: 'a', at: T0 },
    { lureId: 'b', at: T0 + 30 * min },
  ];
  it('donne le leurre actif', () => {
    expect(lureAt(ch, T0 - 1)).toBeNull();
    expect(lureAt(ch, T0 + 10 * min)).toBe('a');
    expect(lureAt(ch, T0 + 30 * min)).toBe('b');
  });
});

describe('rendement & formats', () => {
  it('prises par heure', () => {
    expect(perHour(6, 4 * HOUR)).toBe(1.5);
    expect(perHour(1, 5 * min)).toBeNull();
    expect(formatPerHour(1.5)).toBe('1,5/h');
    expect(formatPerHour(null)).toBe('—');
  });
  it('durées', () => {
    expect(formatDuration(125 * min)).toBe('2:05');
    expect(formatDuration(45 * min, { short: true })).toBe('45 min');
    expect(formatChrono(HOUR + 2 * min + 3000)).toBe('1:02:03');
  });
  it('session éclair périmée après 2 h', () => {
    expect(isQuickSessionStale(T0, T0 + 119 * min)).toBe(false);
    expect(isQuickSessionStale(T0, T0 + 2 * HOUR)).toBe(true);
  });
  it('coéquipiers', () => {
    expect(parseCompanions('["Paul"," ",3,"Léa"]')).toEqual(['Paul', 'Léa']);
    expect(parseCompanions('oops')).toEqual([]);
    expect(parseCompanions(null)).toEqual([]);
  });
});
