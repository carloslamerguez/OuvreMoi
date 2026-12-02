import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { getEvent, softDeleteEvent, updateEvent, type CatchPatch, type EventPatch, type EventRow } from '@/db/repos/events';
import { deletePhotoRow, listPhotos, type PhotoRow } from '@/db/repos/photos';
import { EVENT_KINDS, EVENT_LABELS, LIMITS, WATER_COLUMN_LABELS, type WaterColumn } from '@/domain/events';
import { formatDay, formatDepth, formatLength, formatTime, formatWeight } from '@/domain/format';
import { addPhoto, deletePhotoFile, photoUri, type PhotoSource } from '@/services/photos';
import { useApp } from '@/state/app';
import { useTheme } from '@/theme/useTheme';
import { Badge } from '@/ui/Badge';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { Row, Screen, Section } from '@/ui/Screen';
import { SpeciesChips, useSpecies } from '@/ui/SpeciesPicker';
import { Stepper } from '@/ui/Stepper';
import { Txt } from '@/ui/Txt';

const QUICK_LENGTHS = [20, 30, 40, 50, 60, 70, 80, 90, 100];

export default function CompleteEvent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const t = useTheme();
  const species = useSpecies();
  const bump = useApp((s) => s.bump);
  const setCurrentSpecies = useApp((s) => s.setCurrentSpecies);
  const [ev, setEv] = useState<EventRow | null>(null);
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [notes, setNotes] = useState('');

  const reload = useCallback(async () => {
    if (!id) return;
    const row = await getEvent(db, id);
    setEv(row);
    if (row) {
      setNotes(row.notes ?? '');
      setPhotos(await listPhotos(db, 'catch', id));
    }
  }, [db, id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Chaque modification est écrite tout de suite : rien n'est perdu si on quitte l'écran. */
  const save = async (evPatch: EventPatch, caPatch: CatchPatch = {}) => {
    if (!id) return;
    await updateEvent(db, id, evPatch, caPatch);
    bump();
    await reload();
  };

  if (!ev) {
    return (
      <Screen edges={[]}>
        <Txt dim>Chargement…</Txt>
      </Screen>
    );
  }

  const isCatch = ev.kind === 'catch';
  const when = new Date(ev.occurred_at);

  const onPhoto = async (source: PhotoSource) => {
    try {
      const photoId = await addPhoto(db, source, { type: 'catch', id: ev.id });
      if (photoId && !ev.cover_photo_id) await save({}, { cover_photo_id: photoId });
      else await reload();
    } catch (e) {
      Alert.alert('Photo', e instanceof Error ? e.message : String(e));
    }
  };

  const onPhotoLongPress = (p: PhotoRow) => {
    Alert.alert('Photo', undefined, [
      { text: 'Photo principale', onPress: () => void save({}, { cover_photo_id: p.id }) },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deletePhotoRow(db, p.id);
          deletePhotoFile(p.uri);
          bump();
          await reload();
        },
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const onDelete = () => {
    Alert.alert('Supprimer cet événement ?', 'Il disparaîtra du carnet et des stats.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await softDeleteEvent(db, ev.id);
          bump();
          router.back();
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: isCatch ? 'Compléter la prise' : EVENT_LABELS[ev.kind] }} />
      <Screen
        scroll
        edges={['bottom']}
        footer={
          <Row>
            <BigButton label="Supprimer" tone="danger" style={{ flex: 1 }} onPress={onDelete} />
            <BigButton label="✓ OK" tone="primary" style={{ flex: 2 }} onPress={() => router.back()} />
          </Row>
        }
      >
        <View style={{ gap: 6 }}>
          <Txt dim>
            {formatDay(when)} · {formatTime(when)} ·{' '}
            {ev.loc_status === 'precise'
              ? `GPS ±${Math.round(ev.acc_m ?? 0)} m`
              : ev.loc_status === 'last_known'
                ? 'GPS approx.'
                : 'sans GPS'}
          </Txt>
          {isCatch && ev.needs_review ? <Badge label="à compléter" /> : isCatch ? <Badge label="complète" tone="ok" /> : null}
        </View>

        <Section title="Type">
          <Row wrap>
            {EVENT_KINDS.map((k) => (
              <Chip key={k} label={EVENT_LABELS[k]} selected={ev.kind === k} onPress={() => void save({ kind: k })} />
            ))}
          </Row>
        </Section>

        <Section title="Espèce">
          <SpeciesChips
            species={species}
            selected={ev.species_id}
            onSelect={(sid) => {
              void save({ species_id: sid });
              setCurrentSpecies(sid);
            }}
          />
        </Section>

        {isCatch ? (
          <>
            <Section title="Taille">
              <Stepper
                value={ev.length_cm}
                onChange={(v) => void save({}, { length_cm: v })}
                step={1}
                bigStep={5}
                min={LIMITS.lengthCm.min}
                max={LIMITS.lengthCm.max}
                start={ev.species_id === 'pike' ? 60 : 30}
                format={formatLength}
              />
              <Row wrap>
                {QUICK_LENGTHS.map((l) => (
                  <Chip key={l} label={String(l)} minWidth={56} selected={ev.length_cm === l} onPress={() => void save({}, { length_cm: l })} />
                ))}
              </Row>
              <Chip
                label={ev.marked_complete ? '✓ Pas mesuré' : 'Pas mesuré'}
                selected={!!ev.marked_complete}
                onPress={() => void save({}, { marked_complete: ev.marked_complete ? 0 : 1 })}
              />
            </Section>

            <Section title="Photo">
              <Row>
                <BigButton label="📷 Appareil" style={{ flex: 1 }} onPress={() => onPhoto('camera')} />
                <BigButton label="🖼 Pellicule" style={{ flex: 1 }} onPress={() => onPhoto('library')} />
              </Row>
              {photos.length ? (
                <Row wrap>
                  {photos.map((p) => (
                    <Pressable key={p.id} onLongPress={() => onPhotoLongPress(p)} delayLongPress={400}>
                      <Image
                        source={{ uri: photoUri(p.uri) }}
                        style={[
                          styles.photo,
                          { opacity: t.photoOpacity, borderColor: p.id === ev.cover_photo_id ? t.accent : 'transparent' },
                        ]}
                      />
                    </Pressable>
                  ))}
                </Row>
              ) : null}
              {photos.length ? (
                <Txt v="small" dim>
                  Appui long sur une photo : principale / supprimer.
                </Txt>
              ) : null}
            </Section>

            <Section title="Relâché ?">
              <Row>
                <Chip label="Relâché" selected={ev.released === 1} onPress={() => void save({}, { released: 1 })} />
                <Chip label="Gardé" selected={ev.released === 0} onPress={() => void save({}, { released: 0 })} />
              </Row>
            </Section>

            <Section title="Poids (optionnel)">
              <Stepper
                value={ev.weight_g}
                onChange={(v) => void save({}, { weight_g: v })}
                step={100}
                bigStep={500}
                min={LIMITS.weightG.min}
                max={LIMITS.weightG.max}
                start={ev.species_id === 'pike' ? 2000 : 500}
                format={formatWeight}
              />
            </Section>

            <Section title="Profondeur & position">
              <Stepper
                value={ev.depth_m}
                onChange={(v) => void save({}, { depth_m: v })}
                step={0.5}
                bigStep={2}
                min={LIMITS.depthM.min}
                max={LIMITS.depthM.max}
                start={2}
                format={formatDepth}
              />
              <Row wrap>
                {(Object.keys(WATER_COLUMN_LABELS) as WaterColumn[]).map((w) => (
                  <Chip
                    key={w}
                    label={WATER_COLUMN_LABELS[w]}
                    selected={ev.water_column === w}
                    onPress={() => void save({}, { water_column: ev.water_column === w ? null : w })}
                  />
                ))}
              </Row>
            </Section>
          </>
        ) : null}

        <Section title="Notes">
          <TextInput
            value={notes}
            onChangeText={setNotes}
            onEndEditing={() => void save({ notes: notes.trim() || null })}
            placeholder="Touche le micro du clavier pour dicter"
            placeholderTextColor={t.textDim}
            multiline
            style={[
              styles.notes,
              { color: t.text, borderColor: t.border, backgroundColor: t.surfaceAlt, fontSize: 17 * t.fontScale },
            ]}
          />
        </Section>
        <Txt v="small" dim>
          Leurre, conditions et spot arriveront aux étapes 3 à 5.
        </Txt>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  photo: { width: 96, height: 96, borderRadius: 12, borderWidth: 3 },
  notes: { minHeight: 96, borderWidth: 1, borderRadius: 12, padding: 12, textAlignVertical: 'top' },
});
