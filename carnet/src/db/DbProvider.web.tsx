import type { SQLiteDatabase } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { migrate } from './migrate';
import { openWebDb } from './webDb';

/**
 * Aperçu navigateur : SQLite en WebAssembly (sql.js), sauvegardé dans le stockage du navigateur.
 * Même schéma, mêmes requêtes que sur l'iPhone.
 */
const Ctx = createContext<SQLiteDatabase | null>(null);

export function DbProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    openWebDb()
      .then(async (d) => {
        await migrate(d);
        setDb(d);
      })
      .catch((e: unknown) => setError(String(e)));
  }, []);
  if (error) throw new Error(`Base locale indisponible : ${error}`);
  if (!db) return <View style={{ flex: 1, backgroundColor: '#0B0F14' }} />;
  return <Ctx.Provider value={db}>{children}</Ctx.Provider>;
}

export function useDb(): SQLiteDatabase {
  const db = useContext(Ctx);
  if (!db) throw new Error('useDb hors DbProvider');
  return db;
}
