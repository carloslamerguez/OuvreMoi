import { View } from 'react-native';

import { LIGHT_LABELS, MOON_EMOJI, MOON_LABELS } from '@/domain/astro';
import { formatTime } from '@/domain/format';
import type { SkyNow } from '@/ui/hooks';
import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

export function SkyLine({ sky, compact }: { sky: SkyNow | null; compact?: boolean }) {
  const t = useTheme();
  if (!sky) {
    return (
      <Txt v="small" dim>
        Soleil & lune : position inconnue (active le GPS ou crée un spot).
      </Txt>
    );
  }
  const { astro, solunar } = sky;
  const tm = (v: number | null) => (v ? formatTime(new Date(v)) : '—');
  const sol =
    solunar.kind === 'major'
      ? 'période majeure en cours'
      : solunar.kind === 'minor'
        ? 'période mineure en cours'
        : solunar.next
          ? `${solunar.next.kind === 'major' ? 'majeure' : 'mineure'} à ${tm(solunar.next.start)}`
          : '—';
  return (
    <View style={{ gap: 2 }}>
      <Txt v={compact ? 'small' : 'body'}>
        {MOON_EMOJI[astro.moonPhaseName]} {MOON_LABELS[astro.moonPhaseName]} {Math.round(astro.moonIllum * 100)} % · {LIGHT_LABELS[astro.light]}
      </Txt>
      <Txt v="small" dim>
        ☀︎ {tm(astro.sunrise)} – {tm(astro.sunset)} · Solunaire : <Txt v="small" color={solunar.kind === 'none' ? t.textDim : t.accent}>{sol}</Txt>
        {sky.source === 'spot' ? ' · (position du spot)' : ''}
      </Txt>
    </View>
  );
}
