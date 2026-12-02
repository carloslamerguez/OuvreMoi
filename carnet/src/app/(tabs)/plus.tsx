import Constants from 'expo-constants';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { setSetting } from '@/db/repos/settings';
import { exportJson } from '@/services/backup';
import { useApp } from '@/state/app';
import { THEMES, type ThemeName } from '@/theme/themes';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { Row, Screen, Section } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Plus() {
  const db = useSQLiteContext();
  const { theme, setTheme } = useApp();
  const [busy, setBusy] = useState(false);

  const chooseTheme = (name: ThemeName) => {
    setTheme(name);
    void setSetting(db, 'theme', name);
  };

  const doExport = async () => {
    setBusy(true);
    try {
      const { counts } = await exportJson(db);
      const n = (counts.events ?? 0) + (counts.sessions ?? 0);
      if (n === 0) Alert.alert('Export', 'Le carnet est encore vide, mais le fichier a bien été créé.');
    } catch (e) {
      Alert.alert('Export impossible', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Txt v="xl">Plus</Txt>

      <Section title="Affichage">
        <Row wrap>
          {(Object.keys(THEMES) as ThemeName[]).map((k) => (
            <Chip key={k} label={THEMES[k].label} selected={theme === k} onPress={() => chooseTheme(k)} />
          ))}
        </Row>
        <Txt v="small" dim>
          Astuce nuit : Réglages iOS › Accessibilité › Raccourci accessibilité › Filtres de couleur (rouge) — triple clic sur le bouton latéral pour
          tout passer en rouge, y compris le clavier.
        </Txt>
      </Section>

      <Section title="Sauvegarde">
        <BigButton label={busy ? 'Export…' : 'Exporter le carnet (JSON)'} tone="primary" onPress={doExport} disabled={busy} />
        <Txt v="small" dim>
          Enregistre le fichier dans Fichiers / iCloud Drive via la feuille de partage. Les photos ne sont pas encore incluses (étape 7).
        </Txt>
        <Txt v="small" dim>
          ⚠️ Dans Expo Go, tes données vivent dans Expo Go : ne le supprime pas sans avoir exporté.
        </Txt>
      </Section>

      <Section title="Bientôt">
        <Txt dim>Sessions · Conditions automatiques · Leurres · Spots & carte · Stats · Carte Instagram · Voyages</Txt>
      </Section>

      <Txt v="small" dim style={{ textAlign: 'center' }}>
        Carnet de pêche · v{Constants.expoConfig?.version ?? '?'} · étape 1
      </Txt>
    </Screen>
  );
}
