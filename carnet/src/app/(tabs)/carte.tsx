import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDb } from '@/db/DbProvider';
import { listMappedEvents, type EventRow } from '@/db/repos/events';
import { listSpots, type SpotRow } from '@/db/repos/spots';
import { formatDay, formatLength } from '@/domain/format';
import { confirmAction } from '@/lib/dialog';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { FishMap } from '@/ui/FishMap';
import { useLoad } from '@/ui/hooks';
import { speciesColor } from '@/ui/speciesColors';

export default function MapTab() {
  const db = useDb();
  const t = useTheme();
  const [species, setSpecies] = useState<string | null>(null);
  const load = useCallback(async () => ({ spots: await listSpots(db), catches: await listMappedEvents(db) }), [db]);
  const [{ spots, catches }] = useLoad<{ spots: SpotRow[]; catches: EventRow[] }>(load, { spots: [], catches: [] });

  const speciesInMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of catches) if (c.species_id && c.species_name) m.set(c.species_id, c.species_name);
    return [...m.entries()];
  }, [catches]);
  const shown = catches.filter((c) => !species || c.species_id === species);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ flex: 1 }}>
        <FishMap
          spots={spots}
          catches={shown.map((c) => ({
            id: c.id,
            lat: c.lat!,
            lon: c.lon!,
            label: `${c.species_name ?? 'Prise'}${c.length_cm != null ? ` ${formatLength(c.length_cm)}` : ''}`,
            sub: formatDay(new Date(c.occurred_at)),
            color: speciesColor(c.species_id),
          }))}
          onSpotPress={(id) => router.push(`/spots/${id}`)}
          onCatchPress={(id) => router.push(`/prise/${id}`)}
          onLongPress={(lat, lon) =>
            confirmAction('Nouveau spot ici ?', `${lat.toFixed(4)}, ${lon.toFixed(4)}`, 'Créer', () => router.push(`/spots/nouveau?lat=${lat}&lon=${lon}`))
          }
        />
        <View style={styles.top} pointerEvents="box-none">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
            <Chip label={`Tout (${catches.length})`} selected={!species} onPress={() => setSpecies(null)} />
            {speciesInMap.map(([id, name]) => (
              <Chip key={id} label={name} selected={species === id} onPress={() => setSpecies(id)} />
            ))}
          </ScrollView>
        </View>
        <View style={styles.bottom} pointerEvents="box-none">
          <BigButton label={`📍 Mes spots (${spots.length})`} onPress={() => router.push('/spots')} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 8, left: 0, right: 0 },
  bottom: { position: 'absolute', bottom: 12, left: 12, right: 12 },
});
