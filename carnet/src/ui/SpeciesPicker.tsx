import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';

import { listSpecies, type Species } from '@/db/repos/species';
import { useTheme } from '@/theme/useTheme';

import { BigButton } from './BigButton';
import { Chip } from './Chip';
import { Txt } from './Txt';

export function useSpecies(): Species[] {
  const db = useSQLiteContext();
  const [list, setList] = useState<Species[]>([]);
  useEffect(() => {
    listSpecies(db).then(setList).catch(() => setList([]));
  }, [db]);
  return list;
}

export function SpeciesChips({
  species,
  selected,
  onSelect,
  showAll = false,
}: {
  species: Species[];
  selected: string | null;
  onSelect: (id: string) => void;
  showAll?: boolean;
}) {
  const [expanded, setExpanded] = useState(showAll);
  const visible = expanded ? species : species.filter((s) => s.is_favorite || s.id === selected);
  return (
    <View style={styles.wrap}>
      {visible.map((s) => (
        <Chip key={s.id} label={s.name_fr} selected={s.id === selected} onPress={() => onSelect(s.id)} />
      ))}
      {!expanded ? <Chip label="Autres…" onPress={() => setExpanded(true)} /> : null}
    </View>
  );
}

/** Feuille plein écran, boutons en bas. */
export function SpeciesPickerModal({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const species = useSpecies();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={[styles.sheet, { backgroundColor: t.surface, borderColor: t.border, paddingBottom: insets.bottom + 12 }]}>
        <Txt v="title">Espèce par défaut</Txt>
        <ScrollView style={{ maxHeight: 420 }}>
          <SpeciesChips
            species={species}
            selected={selected}
            showAll
            onSelect={(id) => {
              onSelect(id);
              onClose();
            }}
          />
        </ScrollView>
        <BigButton label="Fermer" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { padding: 16, gap: 14, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1 },
});
