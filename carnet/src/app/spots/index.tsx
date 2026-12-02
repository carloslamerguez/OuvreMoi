import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Image, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { listSpots, WATER_TYPE_LABELS, type SpotRow } from '@/db/repos/spots';
import { notify } from '@/lib/dialog';
import { quickFix } from '@/services/location';
import { photoUri } from '@/services/photos';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { useLoad } from '@/ui/hooks';
import { Row } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

/** Aperçu navigateur sans GPS : spot de démonstration près de Laval, clairement nommé. */
const DEMO = { lat: 48.0706, lon: -0.7734 };

export default function Spots() {
  const db = useDb();
  const t = useTheme();
  const load = useCallback(() => listSpots(db), [db]);
  const [spots] = useLoad<SpotRow[]>(load, []);

  const here = async () => {
    const fix = await quickFix();
    if (fix) return router.push(`/spots/nouveau?lat=${fix.lat}&lon=${fix.lon}`);
    if (Platform.OS === 'web') return router.push(`/spots/nouveau?lat=${DEMO.lat}&lon=${DEMO.lon}&demo=1`);
    notify('Position inconnue', 'Active la localisation, ou fais un appui long sur la carte à l’endroit du spot.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <FlatList
        data={spots}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        ListEmptyComponent={
          <Txt dim style={{ textAlign: 'center', marginTop: 40 }}>
            Aucun spot. Crée-le sur place, ou par un appui long sur la carte. Tous tes spots restent privés.
          </Txt>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/spots/${item.id}`)}
            style={({ pressed }) => [styles.row, { backgroundColor: t.surface, borderColor: t.border, borderWidth: t.borderWidth }, pressed && { opacity: 0.7 }]}
          >
            {item.photo_uri ? (
              <Image source={{ uri: photoUri(item.photo_uri) }} style={[styles.thumb, { opacity: t.photoOpacity }]} />
            ) : (
              <View style={[styles.thumb, { backgroundColor: t.surfaceAlt, alignItems: 'center', justifyContent: 'center' }]}>
                <Txt v="title">📍</Txt>
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="label">{item.name}</Txt>
              <Txt v="small" dim>
                {[item.water_type ? WATER_TYPE_LABELS[item.water_type] : null, `${item.catches} prise${item.catches > 1 ? 's' : ''}`, `${item.sessions} session${item.sessions > 1 ? 's' : ''}`]
                  .filter(Boolean)
                  .join(' · ')}
              </Txt>
            </View>
            <Txt v="title" dim>
              ›
            </Txt>
          </Pressable>
        )}
      />
      <View style={[styles.footer, { borderColor: t.border }]}>
        <Row>
          <BigButton label="📍 Nouveau spot ici" tone="primary" style={{ flex: 1.4 }} onPress={() => void here()} />
          <BigButton label="Carte" style={{ flex: 1 }} onPress={() => router.navigate('/carte')} />
        </Row>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, minHeight: 76 },
  thumb: { width: 56, height: 56, borderRadius: 10 },
  footer: { padding: 12, paddingBottom: 32, borderTopWidth: StyleSheet.hairlineWidth },
});
