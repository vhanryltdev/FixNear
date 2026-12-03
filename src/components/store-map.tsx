import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { pointToWorld, worldToPoint } from '@/lib/provider-onboarding';
import type { StorePoint } from '@/lib/provider-onboarding';
import { FixNearColors as C } from '@/constants/theme';

export interface StoreMarker { id: string; name: string; point: StorePoint }
export function StoreMap({ selected, onSelect, markers = [], onMarkerPress }: {
  selected?: StorePoint | null; onSelect?: (point: StorePoint) => void;
  markers?: StoreMarker[]; onMarkerPress?: (marker: StoreMarker) => void;
}) {
  const [center, setCenter] = useState<StorePoint>(selected || markers[0]?.point || { latitude: 12, longitude: 122 });
  const [zoom, setZoom] = useState(selected || markers.length ? 13 : 5);
  const [width, setWidth] = useState(320);
  const [tileError, setTileError] = useState(false);
  const height = 300;
  const world = pointToWorld(center, zoom);
  const left = world.x - width / 2;
  const top = world.y - height / 2;
  const tiles: { x: number; y: number }[] = [];
  for (let x = Math.floor(left / 256); x <= Math.floor((left + width) / 256); x++) {
    for (let y = Math.floor(top / 256); y <= Math.floor((top + height) / 256); y++) {
      if (y >= 0 && y < 2 ** zoom) tiles.push({ x, y });
    }
  }
  const move = (x: number, y: number) => setCenter(worldToPoint(world.x + x, world.y + y, zoom));
  const controls = [['Zoom in', '+', () => setZoom(z => Math.min(18, z + 1))], ['Zoom out', '−', () => setZoom(z => Math.max(3, z - 1))],
    ['Pan north', '↑', () => move(0, -128)], ['Pan south', '↓', () => move(0, 128)],
    ['Pan west', '←', () => move(-128, 0)], ['Pan east', '→', () => move(128, 0)]] as const;
  const visibleMarkers: StoreMarker[] = selected ? [...markers, { id: 'selected', name: 'Selected public store', point: selected }] : markers;
  return <View style={{ gap: 8 }}>
    <View style={s.frame} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <Pressable accessibilityLabel={onSelect ? 'Tap map to select your public store location' : 'Public store map'}
        style={{ width: '100%', height }} onPress={e => {
          if (onSelect) onSelect(worldToPoint(left + e.nativeEvent.locationX, top + e.nativeEvent.locationY, zoom));
        }}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {tiles.map(tile => <Image key={`${zoom}:${tile.x}:${tile.y}`} onError={() => setTileError(true)}
            source={{ uri: `https://tile.openstreetmap.org/${zoom}/${((tile.x % 2 ** zoom) + 2 ** zoom) % 2 ** zoom}/${tile.y}.png` }}
            style={{ position: 'absolute', width: 256, height: 256, left: tile.x * 256 - left, top: tile.y * 256 - top }} />)}
        </View>
      </Pressable>
      {visibleMarkers.map(marker => {
        const point = pointToWorld(marker.point, zoom);
        const x = point.x - left; const y = point.y - top;
        return x >= 0 && x <= width && y >= 0 && y <= height ? <Pressable key={marker.id}
          accessibilityRole="button" accessibilityLabel={marker.name} onPress={() => onMarkerPress?.(marker)}
          pointerEvents={marker.id === 'selected' ? 'none' : 'auto'}
          style={{ position: 'absolute', left: x - 18, top: y - 36 }}><MapPin size={36} color={C.primary} fill="white" /></Pressable> : null;
      })}
      <Text style={s.attribution}>© OpenStreetMap contributors</Text>
    </View>
    <View style={s.controls}>{controls.map(([label, text, action]) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} style={s.control} onPress={action}><Text style={s.text}>{text}</Text></Pressable>)}
      {selected || markers.length ? <Pressable style={s.control} accessibilityLabel="Recenter map" onPress={() => { setCenter(selected || markers[0].point); setZoom(14); }}><Text style={s.text}>Recenter</Text></Pressable> : null}
    </View>
    {tileError ? <Text style={s.help}>Map tiles could not load. Check your connection. You can still enter coordinates below.</Text> : null}
  </View>;
}
const s = StyleSheet.create({
  frame: { height: 300, borderRadius: 12, overflow: 'hidden', backgroundColor: '#E2E8F0', borderWidth: 1, borderColor: C.border },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, control: { minWidth: 44, minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 8 },
  text: { color: C.primary, fontWeight: '700' }, help: { color: C.secondaryText, fontSize: 12 },
  attribution: { position: 'absolute', bottom: 0, right: 0, backgroundColor: 'white', padding: 3, fontSize: 10, color: '#334155' },
});
