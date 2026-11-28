import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Bell, ChevronDown, LocateFixed, MapPin, Wrench } from 'lucide-react-native';
import { router } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { areaLabel } from '@/lib/service-area';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { FixNearColors as C } from '@/constants/theme';

export function HomeHeader() {
  const { profile } = useAuth();
  const location = usePreferredLocation();
  return <View style={s.container}>
    <View style={s.row}>
      <View style={s.brand}><View style={s.logo}><Wrench size={22} color="white" /></View>
        <View><Text style={s.title}>FixNear</Text><Text style={s.help}>Find Help. Fix Problems.</Text></View></View>
      <View style={s.actions}>
        <Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push('/notifications')}><Bell size={21} color={C.darkNavy} /></Pressable>
        <Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.push('/profile')}>
          <UserAvatar size={38} url={profile?.avatar_url} name={profile ? `${profile.first_name} ${profile.last_name}` : 'FixNear'} />
        </Pressable>
      </View>
    </View>
    <View style={s.locationRow}>
      <Pressable style={s.location} accessibilityRole="button" accessibilityLabel={`Preferred Location: ${areaLabel(location.preferences.selected)}`} onPress={() => location.open()}>
        <MapPin size={22} color={C.primary} /><View style={{ flex: 1 }}><Text style={s.help}>Your service location</Text>
          <Text numberOfLines={1} style={s.locationValue}>{location.ready ? areaLabel(location.preferences.selected) : 'Restoring your location...'}</Text></View>
        <ChevronDown size={18} color={C.primary} />
      </Pressable>
      <Pressable style={s.locate} disabled={!location.ready} accessibilityRole="button" accessibilityLabel="Locate Me: use GPS once to find your service area" onPress={() => location.open(true)}><LocateFixed size={22} color={C.primary} /></Pressable>
    </View>
    {location.error ? <Pressable accessibilityRole="button" onPress={() => location.open()}><Text style={s.help}>{location.error}</Text></Pressable> : null}
  </View>;
}
const s = StyleSheet.create({
  container: { gap: 14 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { flexDirection: 'row', gap: 10, alignItems: 'center' }, logo: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.darkNavy, fontSize: 22, fontWeight: '800' }, help: { color: C.secondaryText, fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 }, icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, location: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, minHeight: 62, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.white },
  locationValue: { fontSize: 14, fontWeight: '700', color: C.darkNavy }, locate: { width: 48, height: 62, backgroundColor: C.primaryMuted, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
});
