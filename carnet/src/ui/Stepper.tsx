import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { clamp, roundToStep } from '@/domain/events';
import { TOUCH } from '@/theme/themes';
import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

/** Stepper « gros doigts » : [−big] [−] valeur [+] [+big]. Tap sur la valeur = effacer. */
export function Stepper({
  value,
  onChange,
  step,
  bigStep,
  min,
  max,
  start,
  format,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  step: number;
  bigStep?: number;
  min: number;
  max: number;
  /** Valeur de départ au premier appui quand la valeur est vide. */
  start: number;
  format: (v: number | null) => string;
}) {
  const t = useTheme();
  const apply = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    const base = value ?? start - delta;
    onChange(clamp(roundToStep(base + delta, step), min, max));
  };
  const Btn = ({ label, delta }: { label: string; delta: number }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'plus' : 'moins'} ${Math.abs(delta)}`}
      onPress={() => apply(delta)}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: t.surfaceAlt, borderColor: t.border, borderWidth: t.borderWidth },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Txt v="title">{label}</Txt>
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {bigStep ? <Btn label={`−${bigStep}`} delta={-bigStep} /> : null}
      <Btn label="−" delta={-step} />
      <Pressable
        accessibilityLabel="Effacer la valeur"
        onLongPress={() => onChange(null)}
        style={[styles.value, { borderColor: t.border, borderWidth: t.borderWidth }]}
      >
        <Txt v="title" style={{ textAlign: 'center' }}>
          {format(value)}
        </Txt>
      </Pressable>
      <Btn label="+" delta={step} />
      {bigStep ? <Btn label={`+${bigStep}`} delta={bigStep} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: { minWidth: TOUCH, height: TOUCH, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  value: { flex: 1, height: TOUCH, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
