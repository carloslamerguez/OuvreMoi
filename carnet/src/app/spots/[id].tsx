import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Image, View } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { addRule, deleteRule, listRules, updateRule, type RuleRow } from '@/db/repos/rules';
import {
  createSpot, deleteSpot, FISH_CATEGORY_LABELS, getSpot, updateSpot, WATER_TYPE_LABELS,
  type FishCategory, type SpotPatch, type SpotRow, type WaterType,
} from '@/db/repos/spots';
import { formatDay } from '@/domain/format';
import { isMonthDay } from '@/domain/rules';
import { confirmAction, notify } from '@/lib/dialog';
import { quickFix } from '@/services/location';
import { addPhoto, photoUri, type PhotoSource } from '@/services/photos';
import { useApp } from '@/state/app';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { Field } from '@/ui/Field';
import { FishMap } from '@/ui/FishMap';
import { useLoad } from '@/ui/hooks';
import { Row, Screen, Section } from '@/ui/Screen';
import { useSpecies } from '@/ui/SpeciesPicker';
import { Stepper } from '@/ui/Stepper';
import { Txt } from '@/ui/Txt';

const RADII = [200, 500, 1000, 2000];

export default function SpotEdit() {
  const { id, lat, lon, demo } = useLocalSearchParams<{ id: string; lat?: string; lon?: string; demo?: string }>();
  const db = useDb();
  const t = useTheme();
  const bump = useApp((s) => s.bump);
  const species = useSpecies();
  const creating = useRef(false);

  useEffect(() => {
    if (id !== 'nouveau' || creating.current) return;
    creating.current = true;
    (async () => {
      let pos = lat && lon ? { lat: Number(lat), lon: Number(lon) } : await quickFix();
      if (!pos) {
        notify('Position inconnue', 'Impossible de créer le spot sans position.');
        router.back();
        return;
      }
      pos = { lat: pos.lat, lon: pos.lon };
      const name = demo ? 'Spot de démo (aperçu)' : `Spot du ${formatDay(new Date())}`;
      const newId = await createSpot(db, { name, lat: pos.lat, lon: pos.lon });
      bump();
      router.replace(`/spots/${newId}`);
    })().catch(() => {});
  }, [db, id, lat, lon, demo, bump]);

  const load = useCallback(async () => {
    if (!id || id === 'nouveau') return null;
    const spot = await getSpot(db, id);
    return spot ? { spot, rules: await listRules(db, id) } : null;
  }, [db, id]);
  const [data, reload] = useLoad<{ spot: SpotRow; rules: RuleRow[] } | null>(load, null);

  if (!data) {
    return (
      <Screen edges={['bottom']}>
        <Txt dim>{id === 'nouveau' ? 'Création…' : 'Chargement…'}</Txt>
      </Screen>
    );
  }
  const { spot, rules } = data;
  const save = async (patch: Partial<SpotPatch>) => {
    await updateSpot(db, spot.id, patch);
    bump();
    reload();
  };
  const onPhoto = async (source: PhotoSource) => {
    try {
      await addPhoto(db, source, { type: 'spot', id: spot.id });
      bump();
      reload();
    } catch (e) {
      notify('Photo', e instanceof Error ? e.message : String(e));
    }
  };
  const moveHere = async () => {
    const fix = await quickFix();
    if (!fix) return notify('Position inconnue', 'Active la localisation.');
    confirmAction('Déplacer le spot ?', 'Le spot prendra ta position actuelle.', 'Déplacer', () => void save({ lat: fix.lat, lon: fix.lon }));
  };
  const ruleSave = async (rid: string, patch: Parameters<typeof updateRule>[2]) => {
    await updateRule(db, rid, patch);
    reload();
  };

  return (
    <>
      <Stack.Screen options={{ title: spot.name }} />
      <Screen
        scroll
        edges={['bottom']}
        footer={
          <Row>
            <BigButton
              label="Supprimer"
              tone="danger"
              style={{ flex: 1 }}
              onPress={() =>
                confirmAction('Supprimer ce spot ?', 'Les prises restent dans le carnet, sans spot.', 'Supprimer', async () => {
                  await deleteSpot(db, spot.id);
                  bump();
                  router.back();
                })
              }
            />
            <BigButton label="✓ OK" tone="primary" style={{ flex: 2 }} onPress={() => router.back()} />
          </Row>
        }
      >
        <FishMap height={200} spots={[spot]} catches={[]} />
        <Txt v="small" dim>
          {spot.lat.toFixed(5)}, {spot.lon.toFixed(5)} · {spot.catches} prise{spot.catches > 1 ? 's' : ''} · {spot.sessions} session{spot.sessions > 1 ? 's' : ''} · privé, jamais exporté sur les cartes Instagram
        </Txt>

        <Section title="Nom">
          <Field value={spot.name} placeholder="Nom du spot" onSave={(v) => v && void save({ name: v })} />
        </Section>

        <Section title="Type d’eau">
          <Row wrap>
            {(Object.keys(WATER_TYPE_LABELS) as WaterType[]).map((k) => (
              <Chip key={k} label={WATER_TYPE_LABELS[k]} selected={spot.water_type === k} onPress={() => void save({ water_type: k })} />
            ))}
          </Row>
        </Section>

        <Section title="Catégorie piscicole">
          <Row wrap>
            {(Object.keys(FISH_CATEGORY_LABELS) as FishCategory[]).map((k) => (
              <Chip key={k} label={FISH_CATEGORY_LABELS[k]} selected={spot.fish_category === k} onPress={() => void save({ fish_category: k })} />
            ))}
          </Row>
        </Section>

        <Section title="Rattachement automatique des prises">
          <Row wrap>
            {RADII.map((r) => (
              <Chip key={r} label={r >= 1000 ? `${r / 1000} km` : `${r} m`} selected={spot.radius_m === r} onPress={() => void save({ radius_m: r })} />
            ))}
          </Row>
          <BigButton label="📍 Déplacer à ma position" onPress={() => void moveHere()} />
        </Section>

        <Section title="Photo">
          {spot.photo_uri ? <Image source={{ uri: photoUri(spot.photo_uri) }} style={{ width: '100%', height: 180, borderRadius: 12, opacity: t.photoOpacity }} /> : null}
          <Row>
            <BigButton label="📷 Appareil" style={{ flex: 1 }} onPress={() => void onPhoto('camera')} />
            <BigButton label="🖼 Pellicule" style={{ flex: 1 }} onPress={() => void onPhoto('library')} />
          </Row>
        </Section>

        <Section title="Accès & parking">
          <Field value={spot.access_notes} placeholder="Chemin, parking, clôture, autorisation…" multiline onSave={(v) => void save({ access_notes: v })} />
        </Section>

        <Section title="Réglementation (saisie à la main)">
          {rules.map((r) => (
            <View key={r.id} style={{ gap: 8, borderTopWidth: 1, borderColor: t.border, paddingTop: 10 }}>
              <Row>
                <Txt v="label" style={{ flex: 1 }}>
                  {r.species_name ?? 'Toutes espèces'}
                </Txt>
                <Chip label={r.no_kill ? 'No-kill ✓' : 'No-kill'} selected={!!r.no_kill} onPress={() => void ruleSave(r.id, { no_kill: r.no_kill ? 0 : 1 })} />
                <Chip label="✕" onPress={() => confirmAction('Supprimer la règle ?', '', 'Supprimer', () => void deleteRule(db, r.id).then(reload))} />
              </Row>
              <Txt v="small" dim>
                Maille (taille minimale)
              </Txt>
              <Stepper value={r.min_size_cm} onChange={(v) => void ruleSave(r.id, { min_size_cm: v })} step={1} bigStep={5} min={1} max={200} start={50} format={(v) => (v == null ? '—' : `${v} cm`)} />
              <Txt v="small" dim>
                Quota par jour
              </Txt>
              <Stepper value={r.daily_quota} onChange={(v) => void ruleSave(r.id, { daily_quota: v })} step={1} min={0} max={50} start={1} format={(v) => (v == null ? '—' : String(v))} />
              <Row>
                <View style={{ flex: 1 }}>
                  <Field value={r.season_start} placeholder="Ouverture MM-JJ" onSave={(v) => (v == null || isMonthDay(v) ? void ruleSave(r.id, { season_start: v }) : notify('Format', 'Écris la date sous la forme MM-JJ, ex. 05-01.'))} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field value={r.season_end} placeholder="Fermeture MM-JJ" onSave={(v) => (v == null || isMonthDay(v) ? void ruleSave(r.id, { season_end: v }) : notify('Format', 'Écris la date sous la forme MM-JJ, ex. 01-31.'))} />
                </View>
              </Row>
              <Field value={r.reserve_notes} placeholder="Réserves, interdictions, parcours…" onSave={(v) => void ruleSave(r.id, { reserve_notes: v })} />
            </View>
          ))}
          <Txt v="small" dim>
            Ajouter une règle pour :
          </Txt>
          <Row wrap>
            <Chip label="Toutes espèces" onPress={() => void addRule(db, spot.id, null).then(reload)} />
            {species
              .filter((s) => s.is_favorite)
              .map((s) => (
                <Chip key={s.id} label={s.name_fr} onPress={() => void addRule(db, spot.id, s.id).then(reload)} />
              ))}
          </Row>
          <Txt v="small" dim>
            Vérifie toujours l’arrêté préfectoral et les règles de l’AAPPMA : l’appli ne fait qu’afficher ce que tu as saisi.
          </Txt>
        </Section>

        <Section title="Notes">
          <Field value={spot.notes} placeholder="Postes, profondeurs, meilleures heures…" multiline onSave={(v) => void save({ notes: v })} />
        </Section>
      </Screen>
    </>
  );
}
