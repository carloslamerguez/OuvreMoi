import type { SQLiteDatabase } from 'expo-sqlite';

import type { AstroSnapshot } from '@/domain/astro';
import type { SolunarState } from '@/domain/solunar';
import { newId } from '@/lib/id';

export type ConditionsContext = 'catch' | 'event' | 'session_start' | 'session_end';

export interface ConditionsRow {
  id: string;
  at: number;
  lat: number | null;
  lon: number | null;
  wx_status: string;
  astro_status: string;
  hydro_status: string;
  water_temp_status: string;
  sunrise: number | null;
  sunset: number | null;
  light: string | null;
  moon_phase: number | null;
  moon_phase_name: string | null;
  moon_illum: number | null;
  solunar: 'major' | 'minor' | 'none' | null;
  solunar_minutes_to_peak: number | null;
  water_temp_c: number | null;
}

/** Instantané : astro calculé tout de suite ; météo / rivière restent « en attente » (étape suivante). */
export async function insertConditions(
  db: SQLiteDatabase,
  c: { context: ConditionsContext; at: number; lat: number | null; lon: number | null; astro: AstroSnapshot | null; solunar: SolunarState | null },
): Promise<string> {
  const id = newId(c.at);
  const now = Date.now();
  const a = c.astro;
  await db.runAsync(
    `INSERT INTO conditions (id, context, at, lat, lon, astro_status,
       sunrise, sunset, civil_dawn, civil_dusk, nautical_dawn, nautical_dusk, sun_alt_deg, light,
       moon_phase, moon_phase_name, moon_illum, moon_alt_deg, solunar, solunar_minutes_to_peak,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    c.context,
    c.at,
    c.lat,
    c.lon,
    a ? 'computed' : 'pending',
    a?.sunrise ?? null,
    a?.sunset ?? null,
    a?.civilDawn ?? null,
    a?.civilDusk ?? null,
    a?.nauticalDawn ?? null,
    a?.nauticalDusk ?? null,
    a?.sunAltDeg ?? null,
    a?.light ?? null,
    a?.moonPhase ?? null,
    a?.moonPhaseName ?? null,
    a?.moonIllum ?? null,
    a?.moonAltDeg ?? null,
    c.solunar?.kind ?? null,
    c.solunar?.minutesToPeak ?? null,
    now,
    now,
  );
  return id;
}

export function getConditions(db: SQLiteDatabase, id: string): Promise<ConditionsRow | null> {
  return db.getFirstAsync<ConditionsRow>('SELECT * FROM conditions WHERE id = ?', id);
}

export async function setWaterTemp(db: SQLiteDatabase, id: string, celsius: number | null): Promise<void> {
  await db.runAsync(
    `UPDATE conditions SET water_temp_c = ?, water_temp_status = ?, water_temp_source = ?, updated_at = ? WHERE id = ?`,
    celsius,
    celsius == null ? 'pending' : 'manual',
    celsius == null ? null : 'manual',
    Date.now(),
    id,
  );
}
