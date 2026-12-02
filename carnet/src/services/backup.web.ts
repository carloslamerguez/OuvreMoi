/** Aperçu navigateur : l'export JSON est téléchargé directement. */
import type { SQLiteDatabase } from 'expo-sqlite';

import { SCHEMA_VERSION } from '@/db/migrations';
import { buildBackup, type Row } from '@/domain/backup';
import { fileStamp } from '@/domain/format';

import { BACKUP_TABLES } from './backupTables';

export async function exportJson(db: SQLiteDatabase): Promise<{ file: string; counts: Record<string, number> }> {
  if (window.self !== window.top) {
    // Aperçu hébergé dans un cadre : les téléchargements y sont bloqués.
    throw new Error('L’export n’est pas disponible dans l’aperçu en ligne. Il marche dans l’appli sur l’iPhone.');
  }
  const tables: Record<string, Row[]> = {};
  for (const t of BACKUP_TABLES) tables[t] = await db.getAllAsync<Row>(`SELECT * FROM ${t}`);
  const name = `carnet-${fileStamp(new Date())}.json`;
  const blob = new Blob([JSON.stringify(buildBackup(SCHEMA_VERSION, tables), null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return { file: name, counts: Object.fromEntries(BACKUP_TABLES.map((t) => [t, tables[t]!.length])) };
}
