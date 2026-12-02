import { View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

/** Barres horizontales en HTML/RN : libellé | barre | valeur (valeur dans sa propre colonne). */
export function HBars({ rows, unit = '' }: { rows: { label: string; value: number; note?: string }[]; unit?: string }) {
  const t = useTheme();
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={{ gap: 8 }}>
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Txt v="small" numberOfLines={1} style={{ width: 120 }}>
            {r.label}
          </Txt>
          <View style={{ flex: 1, height: 18, backgroundColor: t.surfaceAlt, borderRadius: 6, overflow: 'hidden' }}>
            <View style={{ width: `${(r.value / max) * 100}%`, height: '100%', backgroundColor: t.accent, borderRadius: 6 }} />
          </View>
          <Txt v="small" style={{ width: 64, textAlign: 'right' }}>
            {r.note ?? `${r.value}${unit}`}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** Histogramme vertical compact (ex. heures 0–23). */
export function VBars({ values, labels, height = 110 }: { values: number[]; labels: (i: number) => string | null; height?: number }) {
  const t = useTheme();
  const max = Math.max(1, ...values);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 2 }}>
        {values.map((v, i) => (
          <View key={i} style={{ flex: 1, height: `${(v / max) * 100}%`, minHeight: v ? 3 : 1, backgroundColor: v ? t.accent : t.border, borderRadius: 3 }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 2, marginTop: 4 }}>
        {values.map((_, i) => (
          <Txt key={i} v="small" dim style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>
            {labels(i) ?? ''}
          </Txt>
        ))}
      </View>
    </View>
  );
}
