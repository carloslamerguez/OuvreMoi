import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDb } from '@/db/DbProvider';
import { listLures, type LureRow } from '@/db/repos/lures';
import { lureLabel } from '@/domain/lures';
import { useTheme } from '@/theme/useTheme';

import { BigButton } from './BigButton';
import { Chip } from './Chip';
import { LureThumb } from './LureThumb';
import { Row } from './Screen';
import { Txt } from './Txt';

/** Changement de leurre en 2 taps : ouvrir → toucher la vignette. Le sac du jour d'abord. */
export function LurePickerModal({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onClose: () => void;
}) {
  const db = useDb();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [all, setAll] = useState(false);
  const [lures, setLures] = useState<LureRow[]>([]);

  useEffect(() => {
    if (visible) listLures(db, { bagOnly: !all }).then(setLures).catch(() => setLures([]));
  }, [db, visible, all]);

  const pick = (id: string | null) => {
    onSelect(id);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={[styles.sheet, { backgroundColor: t.surface, borderColor: t.border, paddingBottom: insets.bottom + 12 }]}>
        <Row>
          <Txt v="title" style={{ flex: 1 }}>
            Leurre
          </Txt>
          <Chip label="Sac du jour" selected={!all} onPress={() => setAll(false)} />
          <Chip label="Tous" selected={all} onPress={() => setAll(true)} />
        </Row>
        <FlatList
          data={lures}
          keyExtractor={(l) => l.id}
          numColumns={3}
          style={{ maxHeight: 440 }}
          columnWrapperStyle={{ gap: 8 }}
          contentContainerStyle={{ gap: 8 }}
          ListEmptyComponent={
            <Txt dim style={{ paddingVertical: 20 }}>
              {all ? 'Aucun leurre. Ajoute-les dans Plus › Boîte à leurres.' : 'Sac vide : passe sur « Tous » ou remplis le sac dans la boîte à leurres.'}
            </Txt>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => pick(item.id)}
              accessibilityLabel={lureLabel(item)}
              style={({ pressed }) => [
                styles.cell,
                {
                  backgroundColor: item.id === selected ? t.accent : t.surfaceAlt,
                  borderColor: item.id === selected ? t.accent : t.border,
                  borderWidth: t.borderWidth,
                },
                pressed && { opacity: 0.7 },
              ]}
            >
              <LureThumb uri={item.photo_uri} type={item.type} size={64} />
              <Txt v="small" numberOfLines={2} color={item.id === selected ? t.onAccent : t.text} style={{ textAlign: 'center' }}>
                {lureLabel(item)}
              </Txt>
            </Pressable>
          )}
        />
        <Row>
          <BigButton label="Aucun" style={{ flex: 1 }} onPress={() => pick(null)} />
          <BigButton
            label="+ Nouveau"
            style={{ flex: 1 }}
            onPress={() => {
              onClose();
              router.push('/leurres/nouveau');
            }}
          />
          <BigButton label="Fermer" style={{ flex: 1 }} onPress={onClose} />
        </Row>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { padding: 16, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1 },
  cell: { flex: 1, maxWidth: '32%', borderRadius: 14, padding: 8, gap: 6, alignItems: 'center', minHeight: 120 },
});
