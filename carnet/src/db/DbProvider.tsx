import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import type { ReactNode } from 'react';

import { migrate } from './migrate';

/** iPhone : vraie base SQLite (expo-sqlite). La version web est dans DbProvider.web.tsx. */
export function DbProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName="carnet.db" onInit={migrate}>
      {children}
    </SQLiteProvider>
  );
}

export const useDb = (): SQLiteDatabase => useSQLiteContext();
