import { router, useFocusEffect } from 'expo-router';
import { useDb } from '@/db/DbProvider';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { countNeedsReview, hardDeleteEvent, todayCounts } from '@/db/repos/events';
import { setSetting } from '@/db/repos/settings';
import { EVENT_LABELS, type EventKind } from '@/domain/events';
import { formatDay, formatTime } from '@/domain/format';
import { recordQuickEvent } from '@/services/quickEvent';
import { notify } from '@/lib/dialog';
import { useApp } from '@/state/app';
import { TOUCH_LARGE } from '@/theme/themes';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { Badge } from '@/ui/Badge';
import { Row, Screen } from '@/ui/Screen';
import { SpeciesPickerModal, useSpecies } from '@/ui/SpeciesPicker';
import { useToast } from '@/ui/Toast';
import { Txt } from '@/ui/Txt';

const DEBOUNCE_MS = 1200;
const UNDO_MS = 8000;

function useClock(): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Home() {
  const db = useDb();
  const t = useTheme();
  const toast = useToast();
  const now = useClock();
  const species = useSpecies();
  const { currentSpeciesId, setCurrentSpecies, dataVersion, bump } = useApp();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [counts, setCounts] = useState<Record<EventKind, number>>({ catch: 0, strike: 0, follow: 0, lost: 0 });
  const [toReview, setToReview] = useState(0);
  const lastTap = useRef(0);

  const speciesName = useMemo(
    () => species.find((s) => s.id === currentSpeciesId)?.name_fr ?? 'Aucune',
    [species, currentSpeciesId],
  );

  const refresh = useCallback(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    todayCounts(db, start.getTime()).then(setCounts).catch(() => {});
    countNeedsReview(db).then(setToReview).catch(() => {});
  }, [db]);

  useFocusEffect(refresh);
  useEffect(refresh, [dataVersion, refresh]);

  const record = async (kind: EventKind) => {
    const tapAt = Date.now();
    if (tapAt - lastTap.current < DEBOUNCE_MS) return; // double tap involontaire
    lastTap.current = tapAt;
    try {
      const id = await recordQuickEvent(db, kind, { speciesId: currentSpeciesId });
      bump();
      const what = kind === 'catch' ? `${speciesName} · ${formatTime(new Date(tapAt))}` : `${EVENT_LABELS[kind]} · ${formatTime(new Date(tapAt))}`;
      toast({
        message: `✓ ${what}`,
        durationMs: UNDO_MS,
        actions: [
          {
            label: 'Annuler',
            onPress: () => {
              hardDeleteEvent(db, id).then(bump).catch(() => {});
            },
          },
          ...(kind === 'catch' ? [{ label: 'Compléter', onPress: () => router.push(`/prise/${id}`) }] : []),
        ],
      });
    } catch (e) {
      notify('Enregistrement impossible', e instanceof Error ? e.message : String(e));
    }
  };

  const chooseSpecies = (id: string) => {
    setCurrentSpecies(id);
    void setSetting(db, 'current_species_id', id);
  };

  return (
    <Screen>
      {/* Haut : infos (lecture) */}
      <View style={{ gap: 4 }}>
        <Txt v="title">
          {formatDay(now, now)} · {formatTime(now)}
        </Txt>
        <Txt dim>
          Aujourd’hui : {counts.catch} prise{counts.catch > 1 ? 's' : ''} · {counts.strike} touche{counts.strike > 1 ? 's' : ''} ·{' '}
          {counts.follow} suivi{counts.follow > 1 ? 's' : ''} · {counts.lost} décroché{counts.lost > 1 ? 's' : ''}
        </Txt>
        {Platform.OS === 'web' ? (
          <View style={{ marginTop: 6 }}>
            <Badge label="Aperçu navigateur · sans vibration" tone="dim" />
          </View>
        ) : null}
        {toReview > 0 ? (
          <Pressable onPress={() => router.push('/journal?filtre=review')} hitSlop={8} style={{ marginTop: 6 }}>
            <Badge label={`${toReview} à compléter ▸`} />
          </Pressable>
        ) : null}
      </View>

      <View style={{ flex: 1 }} />

      {/* Bas : actions (zone du pouce) */}
      <Pressable
        onPress={() => setPickerOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Espèce par défaut : ${speciesName}. Changer.`}
        style={[styles.speciesRow, { backgroundColor: t.surface, borderColor: t.border, borderWidth: t.borderWidth }]}
      >
        <Txt dim>Espèce</Txt>
        <Txt v="label">{speciesName} ▸</Txt>
      </Pressable>

      <BigButton
        label="PRISE"
        tone="catch"
        labelSize="xl"
        height={220}
        onPress={() => record('catch')}
        accessibilityLabel="Enregistrer une prise"
      />
      <Row>
        {(['strike', 'follow', 'lost'] as const).map((k) => (
          <BigButton key={k} label={EVENT_LABELS[k]} height={TOUCH_LARGE} style={{ flex: 1 }} onPress={() => record(k)} />
        ))}
      </Row>

      <SpeciesPickerModal
        visible={pickerOpen}
        selected={currentSpeciesId}
        onSelect={chooseSpecies}
        onClose={() => setPickerOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  speciesRow: {
    minHeight: 56,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
