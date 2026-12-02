import { checkCatch, inSeason, isMonthDay } from '../rules';

describe('réglementation', () => {
  it('valide MM-JJ', () => {
    expect(isMonthDay('04-25')).toBe(true);
    expect(isMonthDay('13-01')).toBe(false);
    expect(isMonthDay('4-25')).toBe(false);
    expect(isMonthDay(null)).toBe(false);
  });
  it('saison simple (truite 1re cat. : 2e samedi de mars → 3e dim. de sept., approx.)', () => {
    expect(inSeason(new Date(2026, 5, 1), '03-14', '09-20')).toBe(true);
    expect(inSeason(new Date(2026, 11, 2), '03-14', '09-20')).toBe(false);
  });
  it('saison à cheval sur l’année (brochet 2e cat. : fermé février → fin avril)', () => {
    expect(inSeason(new Date(2026, 0, 15), '05-01', '01-31')).toBe(true);
    expect(inSeason(new Date(2026, 2, 15), '05-01', '01-31')).toBe(false);
    expect(inSeason(new Date(2026, 11, 2), '05-01', '01-31')).toBe(true);
  });
  it('saison inconnue → null', () => {
    expect(inSeason(new Date(), null, '01-31')).toBeNull();
  });
  it('maille et fenêtre', () => {
    const rule = { min_size_cm: 60, max_size_cm: null, season_start: '05-01', season_end: '01-31' };
    expect(checkCatch(rule, 55, new Date(2026, 5, 1))).toEqual({ undersize: true, oversize: false, closedSeason: false });
    expect(checkCatch(rule, 82, new Date(2026, 2, 1)).closedSeason).toBe(true);
    expect(checkCatch({ ...rule, max_size_cm: 80 }, 82, new Date(2026, 5, 1)).oversize).toBe(true);
  });
});
