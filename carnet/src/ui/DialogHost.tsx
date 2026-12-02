import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { setDialogListener, type DialogRequest } from '@/lib/dialogBus';
import { useTheme } from '@/theme/useTheme';

import { BigButton } from './BigButton';
import { Txt } from './Txt';

/** Feuille de dialogue en bas d'écran, boutons sous le pouce. Utilisée par la version web. */
export function DialogHost() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [req, setReq] = useState<DialogRequest | null>(null);
  useEffect(() => {
    setDialogListener(setReq);
    return () => setDialogListener(null);
  }, []);
  if (!req) return null;
  const close = () => setReq(null);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Fermer" />
      <View style={[styles.sheet, { backgroundColor: t.surface, borderColor: t.border, paddingBottom: insets.bottom + 16 }]}>
        <Txt v="title">{req.title}</Txt>
        {req.message ? <Txt dim>{req.message}</Txt> : null}
        {req.buttons.map((b) => (
          <BigButton
            key={b.label}
            label={b.label}
            tone={b.destructive ? 'danger' : b.cancel ? 'neutral' : 'primary'}
            onPress={() => {
              close();
              b.onPress?.();
            }}
          />
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { padding: 16, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1 },
});
