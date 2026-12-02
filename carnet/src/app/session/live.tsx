import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { listLureChanges } from '@/db/repos/sessions';
import { EVENT_LABELS } from '@/domain/events';
import { lureLabel, lureSubtitle } from '@/domain/lures';
import { formatChrono, formatDuration, formatPerHour, parseCompanions, perHour, TECHNIQUE_LABELS } from '@/domain/session';
import { changeLure, stopSession } from '@/services/session';
import { useApp } from '@/state/app';
import { TOUCH_LARGE } from '@/theme/themes';
import { useTheme } from '@/theme/useTheme';
import { BigButton } from '@/ui/BigButton';
import { useActiveLure, useActiveSession, useLoad, useNow, useSky } from '@/ui/hooks';
import { LurePickerModal } from '@/ui/LurePicker';
import { LureThumb } from '@/ui/LureThumb';
import { useQuickRecorder } from '@/ui/QuickActions';
import { Row, Screen } from '@/ui/Screen';
import { SkyLine } from '@/ui/SkyLine';
import { Txt } from '@/ui/Txt';

/** Session en cours : plein écran, tout sous le pouce. */
export default function LiveSession() {
  const db = useDb();
  const t = useTheme();
  const now = useNow(1000);
  const session = useActiveSession();
  const lure = useActiveLure();
  const sky = useSky();
  const activeLureId = useApp((s) => s.activeLureId);
  const record = useQuickRecorder();
  const [lureOpen, setLureOpen] = useState(false);
  const sessionId = session?.id ?? null;
  const loadChanges = useCallback(() => (sessionId ? listLureChanges(db, sessionId) : Promise.resolve([])), [db, sessionId]);
  const [changes] = useLoad(loadChanges, []);
  const lureSince = changes.length ? changes[changes.length - 1]!.at : null;

  if (!session) {
    return (
      <Screen edges={['top', 'bottom']} footer={<BigButton label="▶ Démarrer une session" tone="primary" onPress={() => router.replace('/session/nouvelle')} />}>
        <Txt v="title">Pas de session en cours</Txt>
        <BigButton label="‹ Accueil" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const elapsed = now - session.started_at;
  const companions = parseCompanions(session.companions);
  const finish = async () => {
    await stopSession(db, session.id);
    router.replace(`/session/${session.id}`);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ gap: 4 }}>
        <Row>
          <Txt v="xl" style={{ flex: 1, fontVariant: ['tabular-nums'] }}>
            {formatChrono(elapsed)}
          </Txt>
          <Txt v="title">🐟 {session.catches}</Txt>
        </Row>
        <Txt dim>
          ⚡ {session.strikes} touche{session.strikes > 1 ? 's' : ''} · 👀 {session.follows} · ↯ {session.losts} · {formatPerHour(perHour(session.catches, elapsed))}
        </Txt>
        <Txt v="small" dim numberOfLines={2}>
          {session.is_quick ? 'Session éclair' : TECHNIQUE_LABELS[session.technique]}
          {session.spot_name ? ` · ${session.spot_name}` : ''}
          {session.target_name ? ` · ${session.target_name}` : ''}
          {companions.length ? ` · avec ${companions.join(', ')}` : ''}
        </Txt>
        <SkyLine sky={sky} compact />
      </View>

      <View style={{ flex: 1 }} />

      <Pressable
        onPress={() => setLureOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Changer de leurre"
        style={({ pressed }) => [styles.lure, { backgroundColor: t.surface, borderColor: t.border, borderWidth: t.borderWidth }, pressed && { opacity: 0.7 }]}
      >
        <LureThumb uri={lure?.photo_uri ?? null} type={lure?.type ?? null} size={64} />
        <View style={{ flex: 1 }}>
          <Txt v="label" numberOfLines={1}>
            {lure ? lureLabel(lure) : 'Aucun leurre'}
          </Txt>
          <Txt v="small" dim numberOfLines={1}>
            {lure ? lureSubtitle(lure) : 'Touchez pour choisir'}
            {lureSince ? ` · depuis ${formatDuration(now - lureSince, { short: true })}` : ''}
          </Txt>
        </View>
        <Txt v="xl" color={t.accent}>
          ⇄
        </Txt>
      </Pressable>

      <BigButton label="PRISE" tone="catch" labelSize="xl" height={200} onPress={() => record('catch')} accessibilityLabel="Enregistrer une prise" />
      <Row>
        {(['strike', 'follow', 'lost'] as const).map((k) => (
          <BigButton key={k} label={EVENT_LABELS[k]} height={TOUCH_LARGE} style={{ flex: 1 }} onPress={() => record(k)} />
        ))}
      </Row>
      <Row>
        <BigButton label="‹ Accueil" style={{ flex: 1 }} onPress={() => router.back()} />
        <BigButton label="■ Fin (appui long)" tone="danger" style={{ flex: 1.4 }} onLongPress={() => void finish()} onPress={() => {}} />
      </Row>

      <LurePickerModal
        visible={lureOpen}
        selected={activeLureId}
        onSelect={(id) => {
          void changeLure(db, id);
        }}
        onClose={() => setLureOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lure: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, minHeight: 84 },
});
