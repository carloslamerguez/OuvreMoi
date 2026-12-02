import type { SQLiteDatabase } from 'expo-sqlite';

import type { CatchFact } from '@/domain/stats';

export async function loadCatchFacts(db: SQLiteDatabase): Promise<CatchFact[]> {
  const rows = await db.getAllAsync<{
    id: string;
    occurred_at: number;
    species_id: string | null;
    species_name: string | null;
    length_cm: number | null;
    weight_g: number | null;
    lure_id: string | null;
    lure_model: string | null;
    lure_type: string | null;
    lure_length: number | null;
    lure_color: string | null;
    moon_phase_name: string | null;
    light: string | null;
  }>(`
    SELECT e.id, e.occurred_at, e.species_id, s.name_fr AS species_name, c.length_cm, c.weight_g, e.lure_id,
           l.model AS lure_model, l.type AS lure_type, l.length_cm AS lure_length, l.color AS lure_color,
           k.moon_phase_name, k.light
    FROM events e
    JOIN catches c ON c.event_id = e.id
    LEFT JOIN species s ON s.id = e.species_id
    LEFT JOIN lures l ON l.id = e.lure_id
    LEFT JOIN conditions k ON k.id = e.conditions_id
    WHERE e.deleted_at IS NULL AND e.kind = 'catch'
    ORDER BY e.occurred_at`);
  return rows.map((r) => ({
    id: r.id,
    occurredAt: r.occurred_at,
    speciesId: r.species_id,
    speciesName: r.species_name,
    lengthCm: r.length_cm,
    weightG: r.weight_g,
    lureId: r.lure_id,
    lureName: r.lure_id ? [r.lure_model ?? r.lure_type, r.lure_length != null ? `${r.lure_length} cm` : null, r.lure_color].filter(Boolean).join(' ') : null,
    moonPhaseName: r.moon_phase_name,
    light: r.light,
  }));
}

/** Temps de pêche par leurre sur toutes les sessions terminées (hors sessions éclair). */
export async function loadLureEffort(db: SQLiteDatabase): Promise<{ sessions: { id: string; start: number; end: number }[]; changes: { session_id: string; lure_id: string | null; at: number }[] }> {
  const sessions = await db.getAllAsync<{ id: string; start: number; end: number }>(
    'SELECT id, started_at AS start, ended_at AS end FROM sessions WHERE deleted_at IS NULL AND ended_at IS NOT NULL AND is_quick = 0',
  );
  const changes = await db.getAllAsync<{ session_id: string; lure_id: string | null; at: number }>(
    'SELECT session_id, lure_id, at FROM lure_changes ORDER BY at',
  );
  return { sessions, changes };
}
