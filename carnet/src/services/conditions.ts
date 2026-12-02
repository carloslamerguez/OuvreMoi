import type { SQLiteDatabase } from 'expo-sqlite';

import { insertConditions, type ConditionsContext } from '@/db/repos/conditions';
import { astroAt } from '@/domain/astro';
import { solunarAround, solunarAt } from '@/domain/solunar';

/**
 * Instantané de conditions. Étape actuelle : soleil, lune et solunaire calculés sur place (sans réseau).
 * La météo (Open-Meteo) et la rivière (Hub'Eau) seront ajoutées ici, avec la file de rattrapage.
 */
export async function snapshotConditions(
  db: SQLiteDatabase,
  context: ConditionsContext,
  at: number,
  pos: { lat: number; lon: number } | null,
): Promise<string> {
  const astro = pos ? astroAt(new Date(at), pos.lat, pos.lon) : null;
  const solunar = pos ? solunarAt(at, solunarAround(at, pos.lat, pos.lon)) : null;
  return insertConditions(db, { context, at, lat: pos?.lat ?? null, lon: pos?.lon ?? null, astro, solunar });
}
