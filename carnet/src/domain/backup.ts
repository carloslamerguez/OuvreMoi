/** Format de sauvegarde JSON (versionné). Les photos ne sont pas embarquées à ce stade. */

export const BACKUP_FORMAT_VERSION = 1;

export type Row = Record<string, unknown>;

export interface BackupFile {
  app: 'carnet-peche';
  format_version: number;
  schema_version: number;
  exported_at: string;
  tables: Record<string, Row[]>;
}

export function buildBackup(schemaVersion: number, tables: Record<string, Row[]>, now: Date = new Date()): BackupFile {
  return {
    app: 'carnet-peche',
    format_version: BACKUP_FORMAT_VERSION,
    schema_version: schemaVersion,
    exported_at: now.toISOString(),
    tables,
  };
}

export function parseBackup(json: string): BackupFile {
  const data = JSON.parse(json) as Partial<BackupFile>;
  if (data.app !== 'carnet-peche') throw new Error("Ce fichier n'est pas une sauvegarde du carnet.");
  if (typeof data.format_version !== 'number' || data.format_version > BACKUP_FORMAT_VERSION) {
    throw new Error('Sauvegarde créée par une version plus récente de l’appli.');
  }
  if (!data.tables || typeof data.tables !== 'object') throw new Error('Sauvegarde vide ou corrompue.');
  return data as BackupFile;
}

export function backupSummary(b: BackupFile): Record<string, number> {
  return Object.fromEntries(Object.entries(b.tables).map(([k, rows]) => [k, rows.length]));
}
