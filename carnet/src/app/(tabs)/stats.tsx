import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDb } from '@/db/DbProvider';
import { listLures } from '@/db/repos/lures';
import { loadCatchFacts, loadLureEffort } from '@/db/repos/stats';
import { LIGHT_LABELS, MOON_LABELS, type Light, type MoonPhaseName } from '@/domain/astro';
import { formatDay, formatLength, formatWeight } from '@/domain/format';
import { lureLabel } from '@/domain/lures';
import { formatPerHour, lureDurations, perHour } from '@/domain/session';
import { byHour, byMonth, countBy, filterCatches, recordsBySpecies, type CatchFact } from '@/domain/stats';
import { useTheme } from '@/theme/useTheme';
import { HBars, VBars } from '@/ui/Bars';
import { Chip } from '@/ui/Chip';
import { useLoad } from '@/ui/hooks';
import { Section } from '@/ui/Screen';
import { useSpecies } from '@/ui/SpeciesPicker';
import { Txt } from '@/ui/Txt';

const MIN_LENGTHS = [null, 40, 60, 80, 100] as const;
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const YEAR_MS = 365 * 86_400_000;

interface Data {
  facts: CatchFact[];
  lureEffort: Map<string, number>;
  lureNames: Map<string, string>;
}

export default function Stats() {
  const db = useDb();
  const t = useTheme();
  const species = useSpecies();
  const [speciesId, setSpeciesId] = useState<string | null>(null);
  const [minLength, setMinLength] = useState<number | null>(null);
  const [lastYear, setLastYear] = useState(false);

  const load = useCallback(async (): Promise<Data> => {
    const facts = await loadCatchFacts(db);
    const { sessions, changes } = await loadLureEffort(db);
    const lureEffort = new Map<string, number>();
    for (const s of sessions) {
      const d = lureDurations(
        changes.filter((c) => c.session_id === s.id).map((c) => ({ lureId: c.lure_id, at: c.at })),
        s.start,
        s.end,
      );
      for (const [k, ms] of d) lureEffort.set(k, (lureEffort.get(k) ?? 0) + ms);
    }
    const lureNames = new Map((await listLures(db, { includeArchived: true })).map((l) => [l.id, lureLabel(l)]));
    return { facts, lureEffort, lureNames };
  }, [db]);
  const [data] = useLoad<Data>(load, { facts: [], lureEffort: new Map(), lureNames: new Map() });

  const facts = useMemo(
    () => filterCatches(data.facts, { speciesId, minLengthCm: minLength, since: lastYear ? Date.now() - YEAR_MS : null }),
    [data.facts, speciesId, minLength, lastYear],
  );
  const records = recordsBySpecies(facts);
  const lures = countBy(facts, (c) => c.lureId, (k) => data.lureNames.get(k) ?? 'Leurre supprimé').slice(0, 8);
  const moon = countBy(facts, (c) => c.moonPhaseName, (k) => MOON_LABELS[k as MoonPhaseName] ?? k);
  const light = countBy(facts, (c) => c.light, (k) => LIGHT_LABELS[k as Light] ?? k);
  const bySpecies = countBy(facts, (c) => c.speciesId, (_k, c) => c.speciesName ?? '?');
  const withConditions = facts.filter((c) => c.moonPhaseName).length;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Txt v="xl">Stats</Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label="Toutes" selected={!speciesId} onPress={() => setSpeciesId(null)} />
          {species
            .filter((s) => s.is_favorite)
            .map((s) => (
              <Chip key={s.id} label={s.name_fr} selected={speciesId === s.id} onPress={() => setSpeciesId(s.id)} />
            ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {MIN_LENGTHS.map((m) => (
            <Chip key={String(m)} label={m == null ? 'Toutes tailles' : `≥ ${m} cm`} selected={minLength === m} onPress={() => setMinLength(m)} />
          ))}
          <Chip label="12 mois" selected={lastYear} onPress={() => setLastYear(!lastYear)} />
        </ScrollView>

        <Section>
          <Txt v="xl">{facts.length}</Txt>
          <Txt dim>
            prise{facts.length > 1 ? 's' : ''} {speciesId || minLength || lastYear ? 'avec ces filtres' : 'au total'}
          </Txt>
        </Section>

        {facts.length === 0 ? (
          <Txt dim>Rien à analyser pour l’instant : enregistre des prises, les graphiques apparaîtront ici.</Txt>
        ) : (
          <>
            <Section title="Records">
              {records.map((r) => (
                <Pressable key={r.id} onPress={() => router.push(`/prise/${r.id}`)} style={{ minHeight: 44, justifyContent: 'center' }}>
                  <Txt>
                    🏆 <Txt v="label">{r.speciesName}</Txt> {formatLength(r.lengthCm)}
                    {r.weightG != null ? ` · ${formatWeight(r.weightG)}` : ''} · {formatDay(new Date(r.occurredAt))}
                  </Txt>
                </Pressable>
              ))}
              {records.length === 0 ? <Txt dim>Aucune prise mesurée.</Txt> : null}
            </Section>

            {!speciesId && bySpecies.length > 1 ? (
              <Section title="Par espèce">
                <HBars rows={bySpecies.map((b) => ({ label: b.label, value: b.count }))} />
              </Section>
            ) : null}

            <Section title="Meilleurs leurres">
              {lures.length ? (
                <HBars
                  rows={lures.map((b) => {
                    const ms = data.lureEffort.get(b.key) ?? 0;
                    const rate = perHour(b.count, ms);
                    return { label: b.label, value: b.count, note: rate != null ? `${b.count} · ${formatPerHour(rate)}` : String(b.count) };
                  })}
                />
              ) : (
                <Txt dim>Aucune prise avec un leurre renseigné.</Txt>
              )}
              <Txt v="small" dim>
                Le « /h » = prises par heure de pêche avec ce leurre (sessions terminées, hors sessions éclair).
              </Txt>
            </Section>

            <Section title="Heure de la journée">
              <VBars values={byHour(facts)} labels={(i) => (i % 6 === 0 ? `${i}h` : null)} />
            </Section>
            <Section title="Mois">
              <VBars values={byMonth(facts)} labels={(i) => MONTHS[i] ?? null} />
            </Section>

            <Section title="Luminosité">
              {light.length ? <HBars rows={light.map((b) => ({ label: b.label, value: b.count }))} /> : <Txt dim>—</Txt>}
            </Section>
            <Section title="Phase de lune">
              {moon.length ? <HBars rows={moon.map((b) => ({ label: b.label, value: b.count }))} /> : <Txt dim>—</Txt>}
            </Section>

            <View style={{ gap: 4 }}>
              <Txt v="small" dim>
                {withConditions}/{facts.length} prises ont leurs conditions (soleil/lune) : il faut une position (GPS ou spot) au moment de la prise.
              </Txt>
              <Txt v="small" dim>
                Ce sont des totaux : ils montrent aussi quand tu vas pêcher. Le rendement par condition (pression, débit…) et les « fenêtres
                favorables » arriveront avec la météo et la rivière.
              </Txt>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
