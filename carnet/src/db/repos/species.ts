import type { SQLiteDatabase } from 'expo-sqlite';

export interface Species {
  id: string;
  name_fr: string;
  short: string | null;
  sort: number;
  is_favorite: number;
}

export function listSpecies(db: SQLiteDatabase): Promise<Species[]> {
  return db.getAllAsync<Species>(
    'SELECT id, name_fr, short, sort, is_favorite FROM species WHERE archived = 0 ORDER BY is_favorite DESC, sort, name_fr',
  );
}
