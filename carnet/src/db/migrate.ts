import type { SQLiteDatabase } from 'expo-sqlite';

import { MIGRATIONS } from './migrations';

/** Applique les migrations manquantes (PRAGMA user_version), chacune dans sa transaction. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(m.up);
      await tx.execAsync(`PRAGMA user_version = ${m.version}`);
    });
  }
}
