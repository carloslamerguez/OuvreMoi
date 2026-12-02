import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';

import { SCHEMA_VERSION } from '@/db/migrations';
import { buildBackup, type Row } from '@/domain/backup';
import { fileStamp } from '@/domain/format';

const TABLES = [
  'species', 'settings', 'trips', 'stations', 'spots', 'spot_rules', 'photos', 'lures', 'rigs',
  'conditions', 'sessions', 'lure_changes', 'track_points', 'events', 'catches', 'jobs',
] as const;

/** Export JSON complet de la base (sans les fichiers photo), puis feuille de partage iOS. */
export async function exportJson(db: SQLiteDatabase): Promise<{ file: string; counts: Record<string, number> }> {
  const tables: Record<string, Row[]> = {};
  for (const t of TABLES) tables[t] = await db.getAllAsync<Row>(`SELECT * FROM ${t}`);
  const backup = buildBackup(SCHEMA_VERSION, tables);
  const file = new File(Paths.cache, `carnet-${fileStamp(new Date())}.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(backup));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: 'Sauvegarde du carnet',
    });
  }
  return { file: file.uri, counts: Object.fromEntries(TABLES.map((t) => [t, tables[t]!.length])) };
}
