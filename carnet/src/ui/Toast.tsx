import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TOUCH } from '@/theme/themes';
import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

interface ToastOptions {
  message: string;
  actions?: ToastAction[];
  durationMs?: number;
}

const Ctx = createContext<(o: ToastOptions) => void>(() => {});
export const useToast = () => useContext(Ctx);

/**
 * Bandeau d'action en HAUT d'écran : la zone du haut est libre sur l'accueil,
 * alors qu'en bas il masquerait Touche / Suivi / Décroché pendant le délai d'annulation.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = useTheme();
  const insets = useSafeAreaInsets();

  const show = useCallback((o: ToastOptions) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ ...o, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), o.durationMs ?? 4000);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <Ctx.Provider value={show}>
      {children}
      {toast ? (
        <View
          pointerEvents="box-none"
          style={[styles.wrap, { top: insets.top + 8 }]}
        >
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.accent, borderWidth: Math.max(2, t.borderWidth) }]}>
            <Txt v="label" style={{ flex: 1 }} numberOfLines={2}>
              {toast.message}
            </Txt>
            {toast.actions?.map((a) => (
              <Pressable
                key={a.label}
                accessibilityRole="button"
                onPress={() => {
                  setToast(null);
                  a.onPress();
                }}
                style={({ pressed }) => [styles.action, { backgroundColor: t.surfaceAlt, borderColor: t.border }, pressed && { opacity: 0.6 }]}
              >
                <Txt v="label" color={t.accent}>
                  {a.label}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 16 },
  action: { minHeight: TOUCH, minWidth: TOUCH, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
