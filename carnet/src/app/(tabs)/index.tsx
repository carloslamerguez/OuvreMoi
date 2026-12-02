import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { countNeedsReview, todayCounts } from '@/db/repos/events';
import { setSetting } from '@/db/repos/settings';
import { EVENT_LABELS } from '@/domain/events';
import { formatDay, formatTime } from '@/domain/format';
import { lureLabel } from '@/domain/lures';
import { formatDuration } from '@/domain/session';
import { changeLure } from '@/services/session';
import { useApp } from '@/state/app';
import { TOUCH_LARGE } from '@/theme/themes';
import { Badge } from '@/ui/Badge';
import { BigButton } from '@/ui/BigButton';
import { useActiveLure, useActiveSession, useLoad, useNow, useSky } from '@/ui/hooks';
import { LurePickerModal } from '@/ui/LurePicker';
import { Row, Screen } from '@/ui/Screen';
import { SkyLine } from '@/ui/SkyLine';
import { SpeciesPickerModal, useSpecies } from '@/ui/SpeciesPicker';
import { PickRow, useQuickRecorder } from '@/ui/QuickActions';
import { Txt } from '@/ui/Txt';

export default function Home() {
  const db = useDb();
  const now = useNow();
  const species = useSpecies();
  const sky = useSky();
  const session = useActiveSession();
  const lure = useActiveLure();
  const { currentSpeciesId, setCurrentSpecies, activeLureId } = useApp();
  const record = useQuickRecorder();
  const [speciesOpen, setSpeciesOpen] = useState(false);
  const [lureOpen, setLureOpen] = useState(false);

  const loadCounts = useCallback(async () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return { counts: await todayCounts(db, start.getTime()), toReview: await countNeedsReview(db) };
  }, [db]);
  const [{ counts, toReview }] = useLoad(loadCounts, { counts: { catch: 0, strike: 0, follow: 0, lost: 0 }, toReview: 0 });

  const speciesName = useMemo(() => species.find((s) => s.id === currentSpeciesId)?.name_fr ?? 'Aucune', [species, currentSpeciesId]);
  const nowDate = new Date(now);
  const pl = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;

  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <Txt v="title">
          {formatDay(nowDate, nowDate)} · {formatTime(nowDate)}
        </Txt>
        <Txt v="small" dim>
          Aujourd’hui : {pl(counts.catch, 'prise')} · {pl(counts.strike, 'touche')} · {pl(counts.follow, 'suivi')} · {pl(counts.lost, 'décroché')}
        </Txt>
        <SkyLine sky={sky} compact />
        <Row wrap>
          {Platform.OS === 'web' ? <Badge label="Aperçu navigateur · sans vibration ni GPS" tone="dim" /> : null}
          {toReview > 0 ? (
            <Pressable onPress={() => router.push('/journal?filtre=review')} hitSlop={8}>
              <Badge label={`${toReview} à compléter ▸`} />
            </Pressable>
          ) : null}
        </Row>
      </View>

      <View style={{ flex: 1 }} />

      <Row>
        <View style={{ flex: 1 }}>
          <PickRow label="Espèce" value={speciesName} onPress={() => setSpeciesOpen(true)} />
        </View>
        <View style={{ flex: 1.3 }}>
          <PickRow label="Leurre" value={lure ? lureLabel(lure) : 'Aucun'} onPress={() => setLureOpen(true)} />
        </View>
      </Row>

      <BigButton label="PRISE" tone="catch" labelSize="xl" height={170} onPress={() => record('catch')} accessibilityLabel="Enregistrer une prise" />
      <Row>
        {(['strike', 'follow', 'lost'] as const).map((k) => (
          <BigButton key={k} label={EVENT_LABELS[k]} height={TOUCH_LARGE} style={{ flex: 1 }} onPress={() => record(k)} />
        ))}
      </Row>
      {session ? (
        <BigButton
          tone="primary"
          label={`● ${session.is_quick ? 'Session éclair' : 'Session'} · ${formatDuration(now - session.started_at)} · ${pl(session.catches, 'prise')}`}
          sub="Ouvrir la session ›"
          onPress={() => router.push('/session/live')}
        />
      ) : (
        <BigButton label="▶ Démarrer une session" onPress={() => router.push('/session/nouvelle')} />
      )}

      <SpeciesPickerModal
        visible={speciesOpen}
        selected={currentSpeciesId}
        onSelect={(id) => {
          setCurrentSpecies(id);
          void setSetting(db, 'current_species_id', id);
        }}
        onClose={() => setSpeciesOpen(false)}
      />
      <LurePickerModal visible={lureOpen} selected={activeLureId} onSelect={(id) => void changeLure(db, id)} onClose={() => setLureOpen(false)} />
    </Screen>
  );
}

