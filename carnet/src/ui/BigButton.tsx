import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { TOUCH } from '@/theme/themes';
import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

type Tone = 'primary' | 'catch' | 'neutral' | 'danger';

export function BigButton({
  label,
  sub,
  onPress,
  onLongPress,
  tone = 'neutral',
  height = TOUCH,
  disabled,
  style,
  labelSize = 'label',
  accessibilityLabel,
}: {
  label: string;
  sub?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  tone?: Tone;
  height?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  labelSize?: 'label' | 'title' | 'xl';
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const colors: Record<Tone, { bg: string; fg: string; border: string }> = {
    primary: { bg: t.accent, fg: t.onAccent, border: t.accent },
    catch: { bg: t.catchBg, fg: t.onCatch, border: t.catchBg },
    neutral: { bg: t.surfaceAlt, fg: t.text, border: t.border },
    danger: { bg: t.surfaceAlt, fg: t.danger, border: t.danger },
  };
  const c = colors[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={700}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        { minHeight: height, backgroundColor: c.bg, borderColor: c.border, borderWidth: t.borderWidth },
        pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <View style={styles.inner}>
        <Txt v={labelSize} color={c.fg} style={styles.center}>
          {label}
        </Txt>
        {sub ? (
          <Txt v="small" color={c.fg} style={[styles.center, { opacity: 0.85 }]}>
            {sub}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 },
  inner: { alignItems: 'center' },
  center: { textAlign: 'center' },
});
