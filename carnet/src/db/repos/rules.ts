import type { SQLiteDatabase } from 'expo-sqlite';

import { newId } from '@/lib/id';

export interface RuleRow {
  id: string;
  spot_id: string;
  species_id: string | null;
  species_name: string | null;
  min_size_cm: number | null;
  max_size_cm: number | null;
  season_start: string | null;
  season_end: string | null;
  daily_quota: number | null;
  no_kill: number;
  reserve_notes: string | null;
}

export function listRules(db: SQLiteDatabase, spotId: string): Promise<RuleRow[]> {
  return db.getAllAsync<RuleRow>(
    `SELECT r.*, s.name_fr AS species_name FROM spot_rules r LEFT JOIN species s ON s.id = r.species_id
     WHERE r.spot_id = ? ORDER BY s.sort`,
    spotId,
  );
}

export async function addRule(db: SQLiteDatabase, spotId: string, speciesId: string | null): Promise<string> {
  const id = newId();
  await db.runAsync('INSERT INTO spot_rules (id, spot_id, species_id, updated_at) VALUES (?, ?, ?, ?)', id, spotId, speciesId, Date.now());
  return id;
}

type RulePatch = Partial<Pick<RuleRow, 'min_size_cm' | 'max_size_cm' | 'season_start' | 'season_end' | 'daily_quota' | 'no_kill' | 'reserve_notes'>>;
const COLS = ['min_size_cm', 'max_size_cm', 'season_start', 'season_end', 'daily_quota', 'no_kill', 'reserve_notes'] as const;

export async function updateRule(db: SQLiteDatabase, id: string, patch: RulePatch): Promise<void> {
  const keys = COLS.filter((k) => k in patch);
  if (!keys.length) return;
  await db.runAsync(
    `UPDATE spot_rules SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
    ...keys.map((k) => patch[k] ?? null),
    Date.now(),
    id,
  );
}

export async function deleteRule(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM spot_rules WHERE id = ?', id);
}
