import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';

import { useTheme } from '@/theme/useTheme';

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.border, height: 88, paddingTop: 6 },
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.textDim,
        tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Accueil', tabBarIcon: ({ color, size }) => <Ionicons name="fish" color={color as string} size={size + 2} /> }}
      />
      <Tabs.Screen
        name="journal"
        options={{ title: 'Carnet', tabBarIcon: ({ color, size }) => <Ionicons name="book" color={color as string} size={size + 2} /> }}
      />
      <Tabs.Screen
        name="plus"
        options={{ title: 'Plus', tabBarIcon: ({ color, size }) => <Ionicons name="menu" color={color as string} size={size + 2} /> }}
      />
    </Tabs>
  );
}
