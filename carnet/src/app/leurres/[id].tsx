import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { useDb } from '@/db/DbProvider';
import { createLure, deleteLure, getLure, updateLure, type LurePatch, type LureRow } from '@/db/repos/lures';
import { LURE_TYPES, LURE_TYPE_LABELS, lureLabel } from '@/domain/lures';
import { confirmAction, notify } from '@/lib/dialog';
import { addPhoto, type PhotoSource } from '@/services/photos';
import { useApp } from '@/state/app';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { Field } from '@/ui/Field';
import { useLoad } from '@/ui/hooks';
import { LureThumb } from '@/ui/LureThumb';
import { Row, Screen, Section } from '@/ui/Screen';
import { Stepper } from '@/ui/Stepper';
import { Txt } from '@/ui/Txt';

export default function LureEdit() {
  const { id, photo } = useLocalSearchParams<{ id: string; photo?: string }>();
  const db = useDb();
  const bump = useApp((s) => s.bump);
  const creating = useRef(false);

  // « nouveau » : on crée la fiche tout de suite (rien n'est perdu), puis on la remplace dans l'historique.
  useEffect(() => {
    if (id !== 'nouveau' || creating.current) return;
    creating.current = true;
    (async () => {
      const newId = await createLure(db);
      if (photo === 'camera' || photo === 'library') {
        try {
          const photoId = await addPhoto(db, photo as PhotoSource, { type: 'lure', id: newId });
          if (photoId) await updateLure(db, newId, { photo_id: photoId });
        } catch (e) {
          notify('Photo', e instanceof Error ? e.message : String(e));
        }
      }
      bump();
      router.replace(`/leurres/${newId}`);
    })().catch(() => {});
  }, [db, id, photo, bump]);

  const load = useCallback(() => (id && id !== 'nouveau' ? getLure(db, id) : Promise.resolve(null)), [db, id]);
  const [lure, reload] = useLoad<LureRow | null>(load, null);

  if (!lure) {
    return (
      <Screen edges={['bottom']}>
        <Txt dim>{id === 'nouveau' ? 'Création…' : 'Chargement…'}</Txt>
      </Screen>
    );
  }

  const save = async (patch: Partial<LurePatch>) => {
    await updateLure(db, lure.id, patch);
    bump();
    reload();
  };
  const onPhoto = async (source: PhotoSource) => {
    try {
      const photoId = await addPhoto(db, source, { type: 'lure', id: lure.id });
      if (photoId) await save({ photo_id: photoId });
    } catch (e) {
      notify('Photo', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: lureLabel(lure) }} />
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
                confirmAction('Supprimer ce leurre ?', 'Les prises gardent leur historique.', 'Supprimer', async () => {
                  await deleteLure(db, lure.id);
                  bump();
                  router.back();
                })
              }
            />
            <BigButton label="✓ OK" tone="primary" style={{ flex: 2 }} onPress={() => router.back()} />
          </Row>
        }
      >
        <Row>
          <LureThumb uri={lure.photo_uri} type={lure.type} size={96} />
          <BigButton label="📷 Photo" style={{ flex: 1 }} onPress={() => void onPhoto('camera')} />
          <BigButton label="🖼" style={{ width: 64 }} onPress={() => void onPhoto('library')} accessibilityLabel="Depuis la pellicule" />
        </Row>

        <Section title="Dans le sac aujourd’hui">
          <Row>
            <Chip label="Oui" selected={!!lure.in_bag} onPress={() => void save({ in_bag: 1 })} />
            <Chip label="Non" selected={!lure.in_bag} onPress={() => void save({ in_bag: 0 })} />
          </Row>
        </Section>

        <Section title="Type">
          <Row wrap>
            {LURE_TYPES.map((k) => (
              <Chip key={k} label={LURE_TYPE_LABELS[k]} selected={lure.type === k} onPress={() => void save({ type: k })} />
            ))}
          </Row>
        </Section>

        <Section title="Modèle, marque, couleur">
          <Field value={lure.model} placeholder="Modèle (ex. Shad, Slender…)" onSave={(v) => void save({ model: v })} />
          <Field value={lure.brand} placeholder="Marque" onSave={(v) => void save({ brand: v })} />
          <Field value={lure.color} placeholder="Couleur (ex. perch, ayu, firetiger)" onSave={(v) => void save({ color: v })} />
        </Section>

        <Section title="Taille">
          <Stepper value={lure.length_cm} onChange={(v) => void save({ length_cm: v })} step={0.5} bigStep={2} min={0.5} max={60} start={8} format={(v) => (v == null ? '—' : `${String(v).replace('.', ',')} cm`)} />
        </Section>
        <Section title="Poids">
          <Stepper value={lure.weight_g} onChange={(v) => void save({ weight_g: v })} step={1} bigStep={5} min={0.5} max={500} start={7} format={(v) => (v == null ? '—' : `${String(v).replace('.', ',')} g`)} />
        </Section>

        <Section title="Notes">
          <Field value={lure.notes} placeholder="Animation, montage, conditions…" multiline onSave={(v) => void save({ notes: v })} />
        </Section>
        <Txt v="small" dim>
          {lure.catches} prise{lure.catches > 1 ? 's' : ''} avec ce leurre.
        </Txt>
      </Screen>
    </>
  );
}
