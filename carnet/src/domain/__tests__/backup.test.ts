import { backupSummary, buildBackup, parseBackup } from '../backup';

describe('backup', () => {
  it('aller-retour JSON', () => {
    const b = buildBackup(1, { events: [{ id: 'x' }], species: [] }, new Date('2026-12-02T10:00:00Z'));
    const back = parseBackup(JSON.stringify(b));
    expect(back.exported_at).toBe('2026-12-02T10:00:00.000Z');
    expect(backupSummary(back)).toEqual({ events: 1, species: 0 });
  });
  it('refuse un fichier étranger ou trop récent', () => {
    expect(() => parseBackup('{"app":"autre"}')).toThrow();
    expect(() => parseBackup(JSON.stringify({ app: 'carnet-peche', format_version: 99, tables: {} }))).toThrow();
  });
});
