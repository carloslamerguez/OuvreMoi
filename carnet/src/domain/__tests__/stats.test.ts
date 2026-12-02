import { byHour, countBy, filterCatches, recordsBySpecies, type CatchFact } from '../stats';

const mk = (o: Partial<CatchFact>): CatchFact => ({
  id: Math.random().toString(36),
  occurredAt: new Date(2026, 5, 1, 7).getTime(),
  speciesId: 'pike',
  speciesName: 'Brochet',
  lengthCm: null,
  weightG: null,
  lureId: null,
  lureName: null,
  moonPhaseName: null,
  light: null,
  ...o,
});

describe('stats', () => {
  const data = [
    mk({ lengthCm: 82, lureId: 'shad', lureName: 'Shad' }),
    mk({ lengthCm: 95, weightG: 6000, lureId: 'jerk', lureName: 'Jerk', occurredAt: new Date(2026, 5, 2, 21).getTime() }),
    mk({ lengthCm: 95, weightG: 5500, lureId: 'shad', lureName: 'Shad' }),
    mk({ speciesId: 'perch', speciesName: 'Perche', lengthCm: 38, lureId: 'shad', lureName: 'Shad' }),
    mk({ speciesId: 'perch', speciesName: 'Perche', lengthCm: null }),
  ];
  it('compte par leurre, trié', () => {
    const b = countBy(data, (c) => c.lureId, (_k, c) => c.lureName ?? '?');
    expect(b.map((x) => [x.key, x.count])).toEqual([
      ['shad', 3],
      ['jerk', 1],
    ]);
  });
  it('records : plus grand, puis plus lourd', () => {
    const r = recordsBySpecies(data);
    expect(r[0]!.lengthCm).toBe(95);
    expect(r[0]!.weightG).toBe(6000);
    expect(r[1]!.speciesId).toBe('perch');
  });
  it('heures', () => {
    const h = byHour(data);
    expect(h[7]).toBe(4);
    expect(h[21]).toBe(1);
  });
  it('filtre brochets ≥ 90 cm', () => {
    expect(filterCatches(data, { speciesId: 'pike', minLengthCm: 90 })).toHaveLength(2);
  });
});
