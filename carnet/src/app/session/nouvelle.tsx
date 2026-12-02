import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { TextInput } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { getLure, type LureRow } from '@/db/repos/lures';
import { knownCompanions } from '@/db/repos/sessions';
import { getSetting } from '@/db/repos/settings';
import { createSpot, findSpotFor, listSpots, type SpotRow } from '@/db/repos/spots';
import { formatDay } from '@/domain/format';
import { lureLabel } from '@/domain/lures';
import { TECHNIQUES, TECHNIQUE_LABELS, type Technique } from '@/domain/session';
import { notify } from '@/lib/dialog';
import { quickFix } from '@/services/location';
import { startSession } from '@/services/session';
import { useApp } from '@/state/app';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { LurePickerModal } from '@/ui/LurePicker';
import { PickRow } from '@/ui/QuickActions';
import { Row, Screen, Section } from '@/ui/Screen';
import { SpeciesChips, useSpecies } from '@/ui/SpeciesPicker';
import { Txt } from '@/ui/Txt';

export default function NewSession() {
  const db = useDb();
  const t = useTheme();
  const species = useSpecies();
  const app = useApp();
  const [spots, setSpots] = useState<SpotRow[]>([]);
  const [spotId, setSpotId] = useState<string | null>(null);
  const [nearHint, setNearHint] = useState<string | null>(null);
  const [fix, setFix] = useState<{ lat: number; lon: number } | null>(null);
  const [technique, setTechnique] = useState<Technique>('bank');
  const [target, setTarget] = useState<string | null>(app.currentSpeciesId);
  const [known, setKnown] = useState<string[]>([]);
  const [companions, setCompanions] = useState<string[]>([]);
  const [newName, setNewName] = useState('');
  const [track, setTrack] = useState(false);
  const [lureId, setLureId] = useState<string | null>(app.activeLureId);
  const [lure, setLure] = useState<LureRow | null>(null);
  const [lureOpen, setLureOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      setSpots(await listSpots(db));
      setKnown(await knownCompanions(db));
      setTechnique(await getSetting<Technique>(db, 'last_technique', 'bank'));
      const f = await quickFix();
      if (f) {
        setFix(f);
        const near = await findSpotFor(db, f.lat, f.lon);
        if (near) {
          setSpotId(near.id);
          setNearHint(`${near.name} (à ${Math.round(near.distanceM)} m)`);
        }
      }
    })().catch(() => {});
  }, [db]);

  useEffect(() => {
    if (lureId) getLure(db, lureId).then(setLure).catch(() => setLure(null));
    else setLure(null);
  }, [db, lureId]);

  const toggleCompanion = (c: string) => setCompanions((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));
  const addCompanion = () => {
    const n = newName.trim();
    if (!n) return;
    if (!known.includes(n)) setKnown((k) => [n, ...k]);
    if (!companions.includes(n)) setCompanions((c) => [...c, n]);
    setNewName('');
  };

  const spotHere = async () => {
    if (!fix) return notify('Position inconnue', 'Active la localisation pour créer un spot ici, ou crée-le depuis Plus › Mes spots.');
    const id = await createSpot(db, { name: `Spot du ${formatDay(new Date())}`, lat: fix.lat, lon: fix.lon });
    setSpots(await listSpots(db));
    setSpotId(id);
  };

  const go = async () => {
    setBusy(true);
    try {
      await startSession(db, { spotId, technique, targetSpeciesId: target, companions, trackEnabled: track, lureId });
      router.replace('/session/live');
    } catch (e) {
      notify('Impossible de démarrer', e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <Screen scroll edges={['bottom']} footer={<BigButton label="▶ C’EST PARTI" tone="primary" height={68} labelSize="title" onPress={go} disabled={busy} />}>
      <Section title="Spot">
        {nearHint ? <Txt v="small" dim>Le plus proche : {nearHint}</Txt> : null}
        <Row wrap>
          <Chip label="Aucun" selected={spotId == null} onPress={() => setSpotId(null)} />
          {spots.slice(0, 8).map((s) => (
            <Chip key={s.id} label={s.name} selected={spotId === s.id} onPress={() => setSpotId(s.id)} />
          ))}
          <Chip label="+ Spot ici" onPress={() => void spotHere()} />
        </Row>
      </Section>

      <Section title="Technique">
        <Row wrap>
          {TECHNIQUES.map((k) => (
            <Chip key={k} label={TECHNIQUE_LABELS[k]} selected={technique === k} onPress={() => setTechnique(k)} />
          ))}
        </Row>
      </Section>

      <Section title="Espèce visée">
        <SpeciesChips species={species} selected={target} onSelect={setTarget} />
      </Section>

      <Section title="Leurre de départ">
        <PickRow label="Leurre" value={lure ? lureLabel(lure) : 'Aucun'} onPress={() => setLureOpen(true)} />
      </Section>

      <Section title="Avec">
        <Row wrap>
          {known.map((c) => (
            <Chip key={c} label={c} selected={companions.includes(c)} onPress={() => toggleCompanion(c)} />
          ))}
        </Row>
        <Row>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            onSubmitEditing={addCompanion}
            placeholder="Prénom (facultatif)"
            placeholderTextColor={t.textDim}
            returnKeyType="done"
            style={{ flex: 1, minHeight: 56, borderWidth: 1, borderColor: t.border, borderRadius: 12, paddingHorizontal: 12, color: t.text, backgroundColor: t.surfaceAlt, fontSize: 17 }}
          />
          <Chip label="Ajouter" onPress={addCompanion} />
        </Row>
      </Section>

      <Section title="Trace GPS">
        <Row>
          <Chip label="Non" selected={!track} onPress={() => setTrack(false)} />
          <Chip label="Oui" selected={track} onPress={() => setTrack(true)} />
        </Row>
        <Txt v="small" dim>
          Enregistrée seulement quand l’appli est ouverte à l’écran (limite d’Expo Go). Un point tous les 25 m environ.
        </Txt>
      </Section>

      <LurePickerModal visible={lureOpen} selected={lureId} onSelect={setLureId} onClose={() => setLureOpen(false)} />
    </Screen>
  );
}
