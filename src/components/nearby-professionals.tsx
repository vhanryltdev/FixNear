import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { MapPin, ShieldCheck, Star } from 'lucide-react-native';
import { router } from 'expo-router';
import { FixNearColors as C } from '@/constants/theme';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { areaLabel } from '@/lib/service-area';
import { useNearbyProfessionals } from '@/hooks/use-nearby-professionals';
import type { NearbyProfessional } from '@/hooks/use-nearby-professionals';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';

export function NearbyProfessionals() {
  const { preferences, open } = usePreferredLocation();
  const { providers, loading, error, retry } = useNearbyProfessionals();
  const label = areaLabel(preferences.selected);
  if (loading) return <View style={s.section}><Text style={s.heading}>Professionals Near You</Text>
    <View style={s.row}><SkeletonLoader width="48%" height={190} /><SkeletonLoader width="48%" height={190} /></View></View>;
  if (!preferences.selected) return <View style={s.empty}><MapPin size={26} color={C.primary} /><Text style={s.heading}>Find professionals in your area</Text>
    <Text style={s.help}>Choose your preferred service location to see professionals who cover it.</Text>
    <Pressable style={s.button} onPress={() => open()}><Text style={s.buttonText}>Select your location</Text></Pressable></View>;
  if (error) return <View style={s.empty}><Text style={s.heading}>Professionals Near You</Text><Text style={s.help}>{error}</Text>
    <Pressable style={s.button} onPress={retry}><Text style={s.buttonText}>Retry nearby professionals</Text></Pressable></View>;
  if (!providers.length) return <View style={s.empty}><Text style={s.heading}>No professionals found for {label}</Text>
    <Text style={s.help}>No approved professional has added coverage for this area yet. Try selecting the entire city or a different service area.</Text>
    <Pressable style={s.button} onPress={() => open()}><Text style={s.buttonText}>Change location</Text></Pressable></View>;
  const available = providers.filter(p => p.available);
  const rated = providers.filter(p => p.rating !== null && Number(p.review_count) > 0)
    .sort((a,b) => Number(b.rating) - Number(a.rating));
  const services = available.flatMap(p => p.services.filter(service => service.availability_status === 'available').map(service => ({ provider: p, service })));
  const renderProvider = (p: NearbyProfessional) => <Pressable key={p.id} style={s.card} accessibilityRole="button" accessibilityLabel={`View ${p.name}`}
    onPress={() => router.push({ pathname: '/providers/[id]', params: { id: p.id } })}>
    <View style={s.row}><UserAvatar size={48} url={p.avatar_url} name={p.name} />{p.is_verified ? <ShieldCheck size={19} color={C.primary} /> : null}</View>
    <Text style={s.name}>{p.name}</Text>{p.specialization ? <Text style={s.help}>{p.specialization}</Text> : null}
    <Text style={s.help}>{label}</Text><Text style={p.available ? s.available : s.help}>{p.available ? 'Accepting bookings' : 'Not available for new bookings'}</Text>
    {Number(p.review_count) > 0 && p.rating !== null ? <View style={s.row}><Star size={15} color={C.starYellow} /><Text style={s.help}>{Number(p.rating).toFixed(1)} ({p.review_count} reviews)</Text></View> : <Text style={s.help}>No reviews yet</Text>}
    <Text style={s.link}>View Profile</Text>
  </Pressable>;
  return <View style={{ gap: 24 }}>
    {[{ title: 'Professionals Near You', items: providers }, { title: 'Available in Your Area', items: available }, { title: 'Top Rated Near You', items: rated }]
      .filter(group => group.items.length > 0).map(group => <View key={group.title} style={s.section}>
        <Text style={s.heading}>{group.title}</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.list}>{group.items.slice(0, 10).map(renderProvider)}</ScrollView></View>)}
    {services.length > 0 ? <View style={s.section}><Text style={s.heading}>Recommended Services Near You</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.list}>
        {services.slice(0, 12).map(({ provider, service }) => <View key={service.id} style={s.card}>
          <Text style={s.name}>{service.title}</Text><Text style={s.help}>{provider.name}</Text><Text style={s.help}>{label}</Text>
          <Text style={s.name}>Price: {Number(service.price).toLocaleString()}</Text>
          <Pressable style={s.button} accessibilityRole="button" accessibilityLabel={`Book ${service.title}`} onPress={() => router.push({ pathname: '/book', params: {
            serviceId: service.id, serviceName: service.title, providerId: provider.id, providerName: provider.name,
            price: String(service.price), category: service.category_id, providerAvatarUrl: provider.avatar_url || '',
          } })}><Text style={s.buttonText}>Book service</Text></Pressable>
        </View>)}
      </ScrollView></View> : null}
  </View>;
}
const s = StyleSheet.create({
  section: { gap: 12 }, heading: { fontSize: 18, fontWeight: '800', color: C.darkNavy }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  list: { gap: 12, paddingBottom: 4 }, card: { width: 238, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 16, gap: 10 },
  name: { fontSize: 15, fontWeight: '700', color: C.darkNavy }, help: { fontSize: 13, color: C.secondaryText, lineHeight: 19 }, available: { color: '#15803D', fontSize: 12, fontWeight: '600' },
  empty: { borderRadius: 18, padding: 20, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, gap: 12 },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 14 }, link: { color: C.primary, fontWeight: '700', paddingVertical: 8 },
});
