import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, View } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { getConditions, type ConditionsRow } from '@/db/repos/conditions';
import { eventLureLabel, listEvents, type EventRow } from '@/db/repos/events';
import { listLures } from '@/db/repos/lures';
import { deleteSession, getSession, listLureChanges, listTrack, type SessionRow } from '@/db/repos/sessions';
import { LIGHT_LABELS, MOON_EMOJI, MOON_LABELS, type Light, type MoonPhaseName } from '@/domain/astro';
import { EVENT_LABELS } from '@/domain/events';
import { formatDay, formatLength, formatTime } from '@/domain/format';
import { lureLabel } from '@/domain/lures';
import { formatDuration, formatPerHour, lureDurations, parseCompanions, perHour, TECHNIQUE_LABELS } from '@/domain/session';
import { confirmAction } from '@/lib/dialog';
import { stopSession } from '@/services/session';
import { useApp } from '@/state/app';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { FishMap } from '@/ui/FishMap';
import { useLoad, useNow } from '@/ui/hooks';
import { Row, Screen, Section } from '@/ui/Screen';
import { speciesColor } from '@/ui/speciesColors';
import { Txt } from '@/ui/Txt';

interface Bilan {
  session: SessionRow | null;
  events: EventRow[];
  lureRows: { key: string; label: string; ms: number; catches: number }[];
  start: ConditionsRow | null;
  end: ConditionsRow | null;
  track: { lat: number; lon: number }[];
}

const EMPTY: Bilan = { session: null, events: [], lureRows: [], start: null, end: null, track: [] };

function condLine(c: ConditionsRow | null): string {
  if (!c || c.astro_status !== 'computed') return 'non disponibles (pas de position)';
  const moon = c.moon_phase_name ? `${MOON_EMOJI[c.moon_phase_name as MoonPhaseName]} ${MOON_LABELS[c.moon_phase_name as MoonPhaseName]}` : '';
  return [c.light ? LIGHT_LABELS[c.light as Light] : null, moon, c.solunar === 'major' ? 'solunaire majeure' : c.solunar === 'minor' ? 'solunaire mineure' : null]
    .filter(Boolean)
    .join(' · ');
}

export default function SessionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const t = useTheme();
  const now = useNow(30_000);
  const bump = useApp((s) => s.bump);

  const load = useCallback(async (): Promise<Bilan> => {
    if (!id) return EMPTY;
    const session = await getSession(db, id);
    if (!session) return EMPTY;
    const events = await listEvents(db, { sessionId: id });
    const changes = await listLureChanges(db, id);
    const lures = new Map((await listLures(db, { includeArchived: true })).map((l) => [l.id, l]));
    const end = session.ended_at ?? Date.now();
    const durations = lureDurations(changes.map((c) => ({ lureId: c.lure_id, at: c.at })), session.started_at, end);
    const lureRows = [...durations.entries()]
      .map(([key, ms]) => {
        const l = key ? lures.get(key) : undefined;
        return {
          key,
          label: l ? lureLabel(l) : 'Sans leurre / inconnu',
          ms,
          catches: events.filter((e) => e.kind === 'catch' && (e.lure_id ?? '') === key).length,
        };
      })
      .filter((r) => r.catches > 0 || r.ms >= 60_000)
      .sort((a, b) => b.catches - a.catches || b.ms - a.ms);
    return {
      session,
      events,
      lureRows,
      start: session.start_conditions_id ? await getConditions(db, session.start_conditions_id) : null,
      end: session.end_conditions_id ? await getConditions(db, session.end_conditions_id) : null,
      track: await listTrack(db, id),
    };
  }, [db, id]);
  const [b] = useLoad(load, EMPTY);
  const s = b.session;
  if (!s) {
    return (
      <Screen edges={['bottom']}>
        <Txt dim>Chargement…</Txt>
      </Screen>
    );
  }
  const duration = (s.ended_at ?? now) - s.started_at;
  const companions = parseCompanions(s.companions);
  const catches = b.events.filter((e) => e.kind === 'catch');
  const mapped = catches.filter((e) => e.lat != null && e.lon != null);

  return (
    <Screen
      scroll
      edges={['bottom']}
      footer={
        <Row>
          <BigButton
            label="Supprimer"
            tone="danger"
            style={{ flex: 1 }}
            onPress={() =>
              confirmAction('Supprimer la session ?', 'Ses prises et événements seront retirés du carnet.', 'Supprimer', async () => {
                await deleteSession(db, s.id);
                bump();
                router.back();
              })
            }
          />
          {s.ended_at ? (
            <BigButton label="✓ OK" tone="primary" style={{ flex: 2 }} onPress={() => router.navigate('/')} />
          ) : (
            <BigButton label="■ Terminer maintenant" tone="primary" style={{ flex: 2 }} onPress={() => void stopSession(db, s.id)} />
          )}
        </Row>
      }
    >
      <View style={{ gap: 4 }}>
        <Txt v="title">
          {formatDay(new Date(s.started_at))} · {formatTime(new Date(s.started_at))}
          {s.ended_at ? ` → ${formatTime(new Date(s.ended_at))}` : ' · en cours'}
        </Txt>
        <Txt dim>
          {s.is_quick ? 'Session éclair' : TECHNIQUE_LABELS[s.technique]}
          {s.spot_name ? ` · ${s.spot_name}` : ''}
          {s.target_name ? ` · ${s.target_name}` : ''}
          {companions.length ? ` · avec ${companions.join(', ')}` : ''}
        </Txt>
      </View>

      <Section title="Bilan">
        <Row wrap gap={16}>
          <Stat label="Durée" value={formatDuration(duration)} />
          <Stat label="Prises" value={String(s.catches)} />
          <Stat label="Rendement" value={formatPerHour(perHour(s.catches, duration))} />
          <Stat label="Touches" value={String(s.strikes)} />
          <Stat label="Suivis" value={String(s.follows)} />
          <Stat label="Décrochés" value={String(s.losts)} />
        </Row>
        {s.is_quick ? (
          <Txt v="small" dim>
            Session éclair : créée automatiquement par une prise hors session. Elle n’entre pas dans les rendements par leurre.
          </Txt>
        ) : null}
      </Section>

      <Section title="Temps par leurre">
        {b.lureRows.length === 0 ? <Txt dim>—</Txt> : null}
        {b.lureRows.map((r) => (
          <View key={r.key || 'none'} style={{ gap: 4 }}>
            <Row>
              <Txt v="label" style={{ flex: 1 }} numberOfLines={1}>
                {r.label}
              </Txt>
              <Txt>
                {formatDuration(r.ms)} · {r.catches} 🐟 · {formatPerHour(perHour(r.catches, r.ms))}
              </Txt>
            </Row>
            <View style={{ height: 8, backgroundColor: t.surfaceAlt, borderRadius: 4 }}>
              <View style={{ width: `${(r.ms / Math.max(1, duration)) * 100}%`, height: 8, backgroundColor: t.accent, borderRadius: 4 }} />
            </View>
          </View>
        ))}
      </Section>

      <Section title="Conditions">
        <Txt>Début : {condLine(b.start)}</Txt>
        <Txt>Fin : {s.ended_at ? condLine(b.end) : '—'}</Txt>
        <Txt v="small" dim>
          Soleil et lune calculés sur le téléphone. Météo et rivière : prochaine étape.
        </Txt>
      </Section>

      {b.track.length > 1 || mapped.length ? (
        <Section title="Carte">
          <FishMap
            height={240}
            spots={[]}
            track={b.track}
            catches={mapped.map((e) => ({
              id: e.id,
              lat: e.lat!,
              lon: e.lon!,
              label: e.species_name ?? 'Prise',
              sub: formatTime(new Date(e.occurred_at)),
              color: speciesColor(e.species_id),
            }))}
            onCatchPress={(cid) => router.push(`/prise/${cid}`)}
          />
        </Section>
      ) : null}

      <Section title={`Événements (${b.events.length})`}>
        {b.events.map((e) => (
          <Pressable key={e.id} onPress={() => router.push(`/prise/${e.id}`)} style={{ minHeight: 48, justifyContent: 'center' }}>
            <Txt>
              {formatTime(new Date(e.occurred_at))} · {e.kind === 'catch' ? (e.species_name ?? 'Prise') : EVENT_LABELS[e.kind]}
              {e.length_cm != null ? ` ${formatLength(e.length_cm)}` : ''}
              {eventLureLabel(e) ? ` · ${eventLureLabel(e)}` : ''} ›
            </Txt>
          </Pressable>
        ))}
      </Section>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ minWidth: 90 }}>
      <Txt v="small" dim>
        {label}
      </Txt>
      <Txt v="title">{value}</Txt>
    </View>
  );
}
