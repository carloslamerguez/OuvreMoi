import { Pressable, StyleSheet } from 'react-native';

import { TOUCH } from '@/theme/themes';
import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

export function Chip({
  label,
  selected,
  onPress,
  minWidth,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  minWidth?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        {
          minWidth,
          backgroundColor: selected ? t.accent : t.surfaceAlt,
          borderColor: selected ? t.accent : t.border,
          borderWidth: t.borderWidth,
        },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Txt v="label" color={selected ? t.onAccent : t.text}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: TOUCH,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
