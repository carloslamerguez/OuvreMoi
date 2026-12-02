import { dayKey, fileStamp, formatDay, formatDepth, formatLength, formatTime, formatWeight } from '../format';

describe('format', () => {
  const now = new Date(2026, 11, 2, 14, 32);
  it('heure 24 h', () => {
    expect(formatTime(new Date(2026, 0, 1, 7, 5))).toBe('07:05');
    expect(formatTime(new Date(2026, 0, 1, 23, 59))).toBe('23:59');
  });
  it('jours relatifs', () => {
    expect(formatDay(new Date(2026, 11, 2, 6), now)).toBe("Aujourd'hui");
    expect(formatDay(new Date(2026, 11, 1, 23), now)).toBe('Hier');
    expect(formatDay(new Date(2026, 10, 28), now)).toBe('Samedi 28 nov.');
    expect(formatDay(new Date(2025, 6, 14), now)).toBe('Lundi 14 juil. 2025');
  });
  it('unités', () => {
    expect(formatLength(82)).toBe('82 cm');
    expect(formatLength(31.5)).toBe('31,5 cm');
    expect(formatWeight(850)).toBe('850 g');
    expect(formatWeight(4200)).toBe('4,2 kg');
    expect(formatWeight(3000)).toBe('3 kg');
    expect(formatDepth(4.5)).toBe('4,5 m');
    expect(formatLength(null)).toBe('—');
  });
  it('clés', () => {
    expect(dayKey(now)).toBe('2026-12-02');
    expect(fileStamp(now)).toBe('20261202-1432');
  });
});
