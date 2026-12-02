import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme/useTheme';

type Variant = 'xl' | 'title' | 'body' | 'label' | 'small';
const SIZES: Record<Variant, { size: number; weight: '400' | '600' | '700' | '800' }> = {
  xl: { size: 34, weight: '800' },
  title: { size: 22, weight: '700' },
  body: { size: 17, weight: '400' },
  label: { size: 17, weight: '600' },
  small: { size: 14, weight: '400' },
};

export function Txt({
  v = 'body',
  dim,
  color,
  style,
  ...rest
}: TextProps & { v?: Variant; dim?: boolean; color?: string }) {
  const t = useTheme();
  const s = SIZES[v];
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={1.6}
      style={[{ fontSize: s.size * t.fontScale, fontWeight: s.weight, color: color ?? (dim ? t.textDim : t.text) }, style]}
    />
  );
}
