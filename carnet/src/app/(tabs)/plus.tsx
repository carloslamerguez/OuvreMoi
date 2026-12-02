import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useDb } from '@/db/DbProvider';
import { useState } from 'react';

import { setSetting } from '@/db/repos/settings';
import { exportJson } from '@/services/backup';
import { notify } from '@/lib/dialog';
import { useApp } from '@/state/app';
import { THEMES, type ThemeName } from '@/theme/themes';
import { BigButton } from '@/ui/BigButton';
import { Chip } from '@/ui/Chip';
import { Row, Screen, Section } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Plus() {
  const db = useDb();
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
      if (n === 0) notify('Export', 'Le carnet est encore vide, mais le fichier a bien été créé.');
    } catch (e) {
      notify('Export impossible', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Txt v="xl">Plus</Txt>

      <Section title="Mon matériel & mes lieux">
        <BigButton label="🎣 Boîte à leurres" onPress={() => router.push('/leurres')} />
        <BigButton label="📍 Mes spots" onPress={() => router.push('/spots')} />
        <BigButton label="⏱ Sessions" onPress={() => router.push('/journal?filtre=sessions')} />
      </Section>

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
        <Txt dim>Météo & rivière automatiques (Open-Meteo, Hub’Eau) · Fenêtres favorables · Montages · Carte Instagram · Voyages · Import</Txt>
      </Section>

      <Txt v="small" dim style={{ textAlign: 'center' }}>
        Carnet de pêche · v{Constants.expoConfig?.version ?? '?'} · étapes 1, 2, 4, 5
      </Txt>
    </Screen>
  );
}
