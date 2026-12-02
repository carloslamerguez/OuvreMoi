import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { hardDeleteEvent } from '@/db/repos/events';
import { EVENT_LABELS, type EventKind } from '@/domain/events';
import { formatTime } from '@/domain/format';
import { notify } from '@/lib/dialog';
import { recordQuickEvent } from '@/services/quickEvent';
import { dropEmptyQuickSession } from '@/services/session';
import { useApp } from '@/state/app';
import { useTheme } from '@/theme/useTheme';

import { useSpecies } from './SpeciesPicker';
import { useToast } from './Toast';
import { Txt } from './Txt';

const DEBOUNCE_MS = 1200;
const UNDO_MS = 8000;

/** Gros bouton PRISE + touches rapides. Partagé entre l'accueil et l'écran de session. */
export function useQuickRecorder() {
  const db = useDb();
  const toast = useToast();
  const species = useSpecies();
  const { currentSpeciesId, activeLureId, bump } = useApp();
  const lastTap = useRef(0);
  const speciesName = species.find((s) => s.id === currentSpeciesId)?.name_fr ?? 'Espèce ?';

  return async (kind: EventKind) => {
    const tapAt = Date.now();
    if (tapAt - lastTap.current < DEBOUNCE_MS) return; // double tap involontaire
    lastTap.current = tapAt;
    try {
      const id = await recordQuickEvent(db, kind, { speciesId: currentSpeciesId, lureId: activeLureId });
      bump();
      const what = kind === 'catch' ? speciesName : EVENT_LABELS[kind];
      toast({
        message: `✓ ${what} · ${formatTime(new Date(tapAt))}`,
        durationMs: UNDO_MS,
        actions: [
          {
            label: 'Annuler',
            onPress: () => {
              hardDeleteEvent(db, id)
                .then(() => dropEmptyQuickSession(db))
                .then(bump)
                .catch(() => {});
            },
          },
          ...(kind === 'catch' ? [{ label: 'Compléter', onPress: () => router.push(`/prise/${id}`) }] : []),
        ],
      });
    } catch (e) {
      notify('Enregistrement impossible', e instanceof Error ? e.message : String(e));
    }
  };
}

export function PickRow({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} : ${value}. Changer.`}
      style={({ pressed }) => [
        styles.pickRow,
        { backgroundColor: t.surface, borderColor: t.border, borderWidth: t.borderWidth },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Txt v="small" dim>
        {label}
      </Txt>
      <Txt v="label" numberOfLines={1}>
        {value} ▸
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pickRow: { minHeight: 60, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, justifyContent: 'center' },
});
