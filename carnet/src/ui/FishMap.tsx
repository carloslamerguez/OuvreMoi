/** Carte iPhone : Apple Plans via react-native-maps (inclus dans Expo Go). */
import MapView, { Callout, Marker, Polyline, type LongPressEvent } from 'react-native-maps';
import { StyleSheet, View } from 'react-native';

import { regionFor } from '@/domain/geo';

import type { FishMapProps } from './FishMap.types';
import { Txt } from './Txt';

export type { FishMapProps } from './FishMap.types';

export function FishMap({ spots, catches, track, onLongPress, onSpotPress, onCatchPress, height }: FishMapProps) {
  const pts = [...spots, ...catches, ...(track ?? [])];
  const region = regionFor(pts);
  return (
    <MapView
      style={height ? { height, borderRadius: 16 } : StyleSheet.absoluteFill}
      initialRegion={region}
      showsUserLocation
      showsCompass
      showsScale
      onLongPress={(e: LongPressEvent) => onLongPress?.(e.nativeEvent.coordinate.latitude, e.nativeEvent.coordinate.longitude)}
    >
      {track && track.length > 1 ? (
        <Polyline coordinates={track.map((p) => ({ latitude: p.lat, longitude: p.lon }))} strokeWidth={4} strokeColor="#38C6A8" />
      ) : null}
      {spots.map((s) => (
        <Marker key={`s-${s.id}`} coordinate={{ latitude: s.lat, longitude: s.lon }} title={s.name} pinColor="#F2B43A">
          <Callout onPress={() => onSpotPress?.(s.id)}>
            <View style={{ padding: 4 }}>
              <Txt v="label" color="#000">
                {s.name}
              </Txt>
              <Txt v="small" color="#333">
                Ouvrir le spot ›
              </Txt>
            </View>
          </Callout>
        </Marker>
      ))}
      {catches.map((c) => (
        <Marker key={`c-${c.id}`} coordinate={{ latitude: c.lat, longitude: c.lon }} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={[styles.dot, { backgroundColor: c.color }]} />
          <Callout onPress={() => onCatchPress?.(c.id)}>
            <View style={{ padding: 4, minWidth: 140 }}>
              <Txt v="label" color="#000">
                {c.label}
              </Txt>
              <Txt v="small" color="#333">
                {c.sub} ›
              </Txt>
            </View>
          </Callout>
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#FFFFFF' },
});
