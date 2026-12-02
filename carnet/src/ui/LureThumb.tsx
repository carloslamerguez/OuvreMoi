import { Image, View } from 'react-native';

import type { LureType } from '@/domain/lures';
import { photoUri } from '@/services/photos';
import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

const TYPE_GLYPH: Partial<Record<LureType, string>> = {
  fly: '🪶',
  spoon: '🥄',
  spinner: '🌀',
  topwater: '〰️',
};

export function LureThumb({ uri, type, size = 56 }: { uri: string | null; type: LureType | null; size?: number }) {
  const t = useTheme();
  if (uri) {
    return <Image source={{ uri: photoUri(uri) }} style={{ width: size, height: size, borderRadius: 10, opacity: t.photoOpacity }} />;
  }
  return (
    <View style={{ width: size, height: size, borderRadius: 10, backgroundColor: t.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
      <Txt v="title">{(type && TYPE_GLYPH[type]) ?? '🎣'}</Txt>
    </View>
  );
}
