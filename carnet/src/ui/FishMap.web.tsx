/**
 * Aperçu navigateur : pas de fond de carte (le chargement d'images externes y est bloqué).
 * On dessine les spots et prises à leur position relative, sur un fond neutre.
 */
import { useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';

import { projectToBox, regionFor } from '@/domain/geo';
import { useTheme } from '@/theme/useTheme';

import type { FishMapProps } from './FishMap.types';
import { Txt } from './Txt';

export type { FishMapProps } from './FishMap.types';

export function FishMap({ spots, catches, track, onSpotPress, onCatchPress, height }: FishMapProps) {
  const t = useTheme();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const pts = [...spots, ...catches, ...(track ?? [])];
  const region = regionFor(pts, { minDelta: 0.02 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const P = (p: { lat: number; lon: number }) => projectToBox(p, region, box.w, box.h);
  return (
    <View
      onLayout={onLayout}
      style={[
        { backgroundColor: t.surfaceAlt, borderRadius: 16, overflow: 'hidden' },
        height ? { height } : { flex: 1 },
      ]}
    >
      <View style={{ position: 'absolute', left: 12, right: 12, bottom: height ? 10 : 90 }}>
        <Txt v="small" dim>
          Aperçu navigateur : fond de carte indisponible. Sur l’iPhone, c’est Apple Plans.
        </Txt>
      </View>
      {box.w > 0 &&
        track?.map((p, i) => {
          const { x, y } = P(p);
          return <View key={`t${i}`} style={{ position: 'absolute', left: x - 2, top: y - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: t.accent }} />;
        })}
      {box.w > 0 &&
        spots.map((s) => {
          const { x, y } = P(s);
          return (
            <Pressable key={s.id} onPress={() => onSpotPress?.(s.id)} style={{ position: 'absolute', left: x - 12, top: y - 30, alignItems: 'center' }}>
              <Txt v="title">📍</Txt>
              <Txt v="small" style={{ fontWeight: '700' }}>
                {s.name}
              </Txt>
            </Pressable>
          );
        })}
      {box.w > 0 &&
        catches.map((c) => {
          const { x, y } = P(c);
          return (
            <Pressable
              key={c.id}
              onPress={() => onCatchPress?.(c.id)}
              accessibilityLabel={c.label}
              style={{ position: 'absolute', left: x - 11, top: y - 11, width: 22, height: 22, borderRadius: 11, backgroundColor: c.color, borderWidth: 2, borderColor: '#fff' }}
            />
          );
        })}
    </View>
  );
}
