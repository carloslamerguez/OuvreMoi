import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DbProvider, useDb } from '@/db/DbProvider';
import { getSetting } from '@/db/repos/settings';
import { ensureLocationPermission } from '@/services/location';
import { restoreSessionState } from '@/services/session';
import { useApp } from '@/state/app';
import type { ThemeName } from '@/theme/themes';
import { useTheme } from '@/theme/useTheme';
import { DialogHost } from '@/ui/DialogHost';
import { ToastProvider } from '@/ui/Toast';

/** Charge les réglages persistés dans le store avant d'afficher l'appli. */
function Boot({ children }: { children: ReactNode }) {
  const db = useDb();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      const theme = await getSetting<ThemeName>(db, 'theme', 'dark');
      const species = await getSetting<string | null>(db, 'current_species_id', 'pike');
      const lure = await getSetting<string | null>(db, 'active_lure_id', null);
      useApp.setState({ theme, currentSpeciesId: species, activeLureId: lure });
      await restoreSessionState(db).catch(() => {});
      setReady(true);
      void ensureLocationPermission();
    })();
  }, [db]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#0B0F14' }} />;
  return <>{children}</>;
}

function ThemedStack() {
  const t = useTheme();
  return (
    <>
      <StatusBar style={t.statusBar} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.text,
          headerTitleStyle: { color: t.text, fontSize: 18 * t.fontScale },
          contentStyle: { backgroundColor: t.bg },
          headerBackTitle: 'Retour',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="prise/[id]" options={{ title: 'Compléter', presentation: 'modal' }} />
        <Stack.Screen name="session/nouvelle" options={{ title: 'Nouvelle session', presentation: 'modal' }} />
        <Stack.Screen name="session/live" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="session/[id]" options={{ title: 'Bilan de session' }} />
        <Stack.Screen name="leurres/index" options={{ title: 'Boîte à leurres' }} />
        <Stack.Screen name="leurres/[id]" options={{ title: 'Leurre' }} />
        <Stack.Screen name="spots/index" options={{ title: 'Mes spots' }} />
        <Stack.Screen name="spots/[id]" options={{ title: 'Spot' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DbProvider>
        <Boot>
          <ToastProvider>
            <ThemedStack />
            <DialogHost />
          </ToastProvider>
        </Boot>
      </DbProvider>
    </SafeAreaProvider>
  );
}

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    // Texte brut : le thème peut ne pas être chargé ici.
    <View style={{ flex: 1, backgroundColor: '#0B0F14', justifyContent: 'center', padding: 24 }}>
      <ErrorText message={error.message} onRetry={retry} />
    </View>
  );
}

function ErrorText({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  return (
    <>
      <Text style={{ color: '#E8EEF4', fontSize: 18, fontWeight: '700' }}>Oups, une erreur</Text>
      <Text style={{ color: '#93A1AF', fontSize: 15, marginVertical: 12 }}>{message}</Text>
      <Pressable onPress={onRetry} style={{ backgroundColor: '#38C6A8', padding: 18, borderRadius: 14 }}>
        <Text style={{ color: '#04130F', fontSize: 17, fontWeight: '700', textAlign: 'center' }}>Réessayer</Text>
      </Pressable>
    </>
  );
}
