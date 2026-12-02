import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { emptyBag, listLures, updateLure, type LureRow } from '@/db/repos/lures';
import { lureLabel, lureSubtitle } from '@/domain/lures';
import { confirmAction } from '@/lib/dialog';
import { useApp } from '@/state/app';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { useLoad } from '@/ui/hooks';
import { LureThumb } from '@/ui/LureThumb';
import { Row } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function LureBox() {
  const db = useDb();
  const t = useTheme();
  const bump = useApp((s) => s.bump);
  const [bagOnly, setBagOnly] = useState(false);
  const load = useCallback(() => listLures(db, { bagOnly }), [db, bagOnly]);
  const [lures] = useLoad<LureRow[]>(load, []);

  const toggleBag = async (l: LureRow) => {
    await updateLure(db, l.id, { in_bag: l.in_bag ? 0 : 1 });
    bump();
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={styles.filters}>
        <Chip label="Tous" selected={!bagOnly} onPress={() => setBagOnly(false)} />
        <Chip label="Sac du jour" selected={bagOnly} onPress={() => setBagOnly(true)} />
        <View style={{ flex: 1 }} />
        <Chip
          label="Vider le sac"
          onPress={() => confirmAction('Vider le sac ?', 'Les leurres restent dans la boîte.', 'Vider', () => void emptyBag(db).then(bump))}
        />
      </View>
      <FlatList
        data={lures}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        ListEmptyComponent={
          <Txt dim style={{ textAlign: 'center', marginTop: 40 }}>
            {bagOnly ? 'Le sac est vide. Coche « Sac » sur les leurres du jour.' : 'Aucun leurre. Prends-en un en photo pour commencer.'}
          </Txt>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/leurres/${item.id}`)}
            style={({ pressed }) => [styles.row, { backgroundColor: t.surface, borderColor: t.border, borderWidth: t.borderWidth }, pressed && { opacity: 0.7 }]}
          >
            <LureThumb uri={item.photo_uri} type={item.type} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="label" numberOfLines={1}>
                {lureLabel(item)}
              </Txt>
              <Txt v="small" dim numberOfLines={1}>
                {lureSubtitle(item)}
                {item.catches ? ` · ${item.catches} 🐟` : ''}
              </Txt>
            </View>
            <Chip label={item.in_bag ? 'Sac ✓' : 'Sac'} selected={!!item.in_bag} onPress={() => void toggleBag(item)} />
          </Pressable>
        )}
      />
      <View style={[styles.footer, { borderColor: t.border }]}>
        <Row>
          <BigButton label="📷 Depuis une photo" tone="primary" style={{ flex: 1.3 }} onPress={() => router.push('/leurres/nouveau?photo=camera')} />
          <BigButton label="+ Sans photo" style={{ flex: 1 }} onPress={() => router.push('/leurres/nouveau')} />
        </Row>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, minHeight: 76 },
  footer: { padding: 12, paddingBottom: 32, borderTopWidth: StyleSheet.hairlineWidth },
});
