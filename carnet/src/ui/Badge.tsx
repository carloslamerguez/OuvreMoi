import { View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

export function Badge({ label, tone = 'warn' }: { label: string; tone?: 'warn' | 'ok' | 'dim' }) {
  const t = useTheme();
  const color = tone === 'warn' ? t.warn : tone === 'ok' ? t.ok : t.textDim;
  return (
    <View style={{ borderColor: color, borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Txt v="small" color={color} style={{ fontWeight: '700' }}>
        {label}
      </Txt>
    </View>
  );
}
