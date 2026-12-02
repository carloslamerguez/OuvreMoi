import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listEvents, type EventRow } from '@/db/repos/events';
import { EVENT_LABELS } from '@/domain/events';
import { dayKey, formatDay, formatLength, formatTime } from '@/domain/format';
import { photoUri } from '@/services/photos';
import { useApp } from '@/state/app';
import { useTheme } from '@/theme/useTheme';
import { Badge } from '@/ui/Badge';
import { Chip } from '@/ui/Chip';
import { Txt } from '@/ui/Txt';

type Filter = 'all' | 'review' | 'catches';

export default function Journal() {
  const db = useSQLiteContext();
  const t = useTheme();
  const params = useLocalSearchParams<{ filtre?: string }>();
  const dataVersion = useApp((s) => s.dataVersion);
  const [filter, setFilter] = useState<Filter>('all');
  const [rows, setRows] = useState<EventRow[]>([]);

  useEffect(() => {
    if (params.filtre === 'review') setFilter('review');
  }, [params.filtre]);

  const load = useCallback(() => {
    listEvents(db, { onlyNeedsReview: filter === 'review' })
      .then((r) => setRows(filter === 'catches' ? r.filter((e) => e.kind === 'catch') : r))
      .catch(() => setRows([]));
  }, [db, filter]);

  useFocusEffect(load);
  useEffect(load, [dataVersion, load]);

  const sections = useMemo(() => {
    const now = new Date();
    const map = new Map<string, { title: string; data: EventRow[] }>();
    for (const r of rows) {
      const d = new Date(r.occurred_at);
      const k = dayKey(d);
      if (!map.has(k)) map.set(k, { title: formatDay(d, now), data: [] });
      map.get(k)!.data.push(r);
    }
    return [...map.values()];
  }, [rows]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={styles.filters}>
        <Chip label="Tout" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Prises" selected={filter === 'catches'} onPress={() => setFilter('catches')} />
        <Chip label="À compléter" selected={filter === 'review'} onPress={() => setFilter('review')} />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 8 }}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <View style={{ backgroundColor: t.bg, paddingVertical: 8 }}>
            <Txt v="label" dim>
              {section.title}
            </Txt>
          </View>
        )}
        ListEmptyComponent={
          <Txt dim style={{ textAlign: 'center', marginTop: 48 }}>
            {filter === 'review' ? 'Rien à compléter. 👌' : 'Aucun événement pour l’instant. Le bouton PRISE est sur l’accueil.'}
          </Txt>
        }
        renderItem={({ item }) => <EventItem row={item} />}
      />
    </SafeAreaView>
  );
}

function EventItem({ row }: { row: EventRow }) {
  const t = useTheme();
  const isCatch = row.kind === 'catch';
  const title = isCatch ? (row.species_name ?? 'Espèce ?') : EVENT_LABELS[row.kind];
  const details = [
    formatTime(new Date(row.occurred_at)),
    isCatch && row.length_cm != null ? formatLength(row.length_cm) : null,
    !isCatch && row.species_name ? row.species_name : null,
    isCatch && row.released != null ? (row.released ? 'relâché' : 'gardé') : null,
    row.loc_status === 'none' ? 'sans GPS' : null,
  ].filter(Boolean);
  return (
    <Pressable
      onPress={() => router.push(`/prise/${row.id}`)}
      style={({ pressed }) => [
        styles.item,
        { backgroundColor: t.surface, borderColor: t.border, borderWidth: t.borderWidth },
        pressed && { opacity: 0.7 },
      ]}
    >
      {row.cover_uri ? (
        <Image source={{ uri: photoUri(row.cover_uri) }} style={[styles.thumb, { opacity: t.photoOpacity }]} />
      ) : (
        <View style={[styles.thumb, { backgroundColor: t.surfaceAlt, alignItems: 'center', justifyContent: 'center' }]}>
          <Txt v="title">{isCatch ? '🐟' : row.kind === 'strike' ? '⚡' : row.kind === 'follow' ? '👀' : '↯'}</Txt>
        </View>
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <Txt v="label">{title}</Txt>
        <Txt dim v="small">
          {details.join(' · ')}
        </Txt>
        {isCatch && row.needs_review ? <Badge label="à compléter" /> : null}
      </View>
      <Txt dim v="title">
        ›
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, minHeight: 76 },
  thumb: { width: 56, height: 56, borderRadius: 10 },
});
