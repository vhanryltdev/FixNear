import React, { useDeferredValue, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Switch } from 'react-native';
import { MapPin, ShieldCheck, SlidersHorizontal } from 'lucide-react-native';
import { FixNearColors as C } from '@/constants/theme';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { areaLabel } from '@/lib/service-area';
import { useNearbyProfessionals } from '@/hooks/use-nearby-professionals';
import type { NearbyProfessional } from '@/hooks/use-nearby-professionals';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { ProviderActions } from '@/components/provider-actions';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';
import { usePresence } from '@/contexts/PresenceContext';

const categories = [['','All services'],['cars','Cars'],['motorcycles','Motorcycle'],['appliances','Appliances'],['home','House Services'],['electronics','Electronics'],['computers','Cellphone & Computer']];
export function NearbyProfessionals({ discovery = false, initialQuery = '' }: { discovery?: boolean; initialQuery?: string }) {
  const { preferences, open } = usePreferredLocation();
  const { isUserOnline } = usePresence();
  const [query, setQuery] = useState(initialQuery.slice(0,160));
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState('');
  const [radius, setRadius] = useState<number | null>(null);
  const [expand, setExpand] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(discovery);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [includeDemo, setIncludeDemo] = useState(false);
  const [scope, setScope] = useState(0);
  const [sort, setSort] = useState('Recommended');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const { providers, loading, error, retry } = useNearbyProfessionals({ query: deferredQuery, category, radius, expand, includeDemo, citywide: scope === 3 || scope === 4 });
  const priceOf = (p: NearbyProfessional) => Math.min(...p.services.map(service => Number(service.price)));
  const filtered = providers.map(p => ({ ...p, services: p.services.filter(service =>
    (minPrice === '' || Number(service.price) >= Number(minPrice)) && (maxPrice === '' || Number(service.price) <= Number(maxPrice))) }))
    .filter(p => p.services.length && (!availableOnly || p.available) && (!verifiedOnly || p.is_verified) && (!onlineOnly || isUserOnline(p.id))
      && (scope === 1 ? p.location_priority === 1 : scope === 2 ? p.location_priority <= 2 : scope === 4 ?
        ['1804527001','1804527002','1804527003','1804527004','1804527005'].includes(p.primary_service_area?.barangay?.code || '') : true));
  filtered.sort((a,b) => {
    if (sort === 'Nearest first') return (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity);
    if (sort === 'Highest rated') return (Number(b.rating) || 0) - (Number(a.rating) || 0);
    if (sort === 'Available first') return Number(b.available) - Number(a.available);
    if (sort === 'Lowest price') return priceOf(a) - priceOf(b);
    return 0;
  });
  const select = (title: string, selected: boolean, onPress: () => void) => <Pressable key={title} accessibilityRole="button" accessibilityState={{ selected }}
    style={[s.option, selected && s.selected]} onPress={onPress}><Text style={[s.help, selected && s.white]}>{title}</Text></Pressable>;
  const toggle = (title: string, value: boolean, onValueChange: (value: boolean) => void) => <View key={title} style={s.row}>
    <Text style={[s.help,{ flex: 1 }]}>{title}</Text><Switch accessibilityLabel={title} value={value} onValueChange={onValueChange} /></View>;
  const renderProvider = (p: NearbyProfessional) => <View key={p.id} style={[s.card, discovery && s.fullCard]}>
    {p.services[0]?.image_url ? <ImageWithFallback source={{ uri: p.services[0].image_url }} containerStyle={s.image} /> : null}
    <View style={s.row}><UserAvatar size={48} url={p.avatar_url} name={p.name} /><Text style={[s.name,{ flex: 1 }]}>{p.name}</Text>{p.is_verified && !p.is_demo ? <ShieldCheck size={19} color={C.primary} /> : null}</View>
    {p.is_demo ? <Text style={s.demo}>Demo Provider</Text> : null}<Text style={s.help}>{p.specialization || p.services[0]?.title}</Text>
    <Text style={s.help}>{p.primary_service_area ? areaLabel(p.primary_service_area) : 'Business location not provided'}</Text>
    <Text style={s.available}>{p.location_priority === 1 ? 'In Your Barangay' : p.location_priority === 2 ? 'Nearby Barangay' : p.location_priority === 4 ? 'Nearby Municipality' : 'Serves Your Area'}</Text>
    {p.distance_km !== null ? <Text style={s.help}>{Number(p.distance_km).toFixed(1)} km straight-line between area centers</Text> : null}
    <Text style={s.help}>{p.available ? 'Accepting bookings' : 'Unavailable for new bookings'}{isUserOnline(p.id) ? ' | Online' : ''}</Text>
    <Text style={s.help}>{p.rating !== null && Number(p.review_count)>0 ? `${Number(p.rating).toFixed(1)} (${p.review_count} reviews)` : 'No reviews yet'}</Text>
    <Text style={s.name}>From PHP {priceOf(p).toLocaleString()}</Text>
    <Text style={s.help} numberOfLines={2}>Coverage: {p.service_areas.map(areaLabel).join('; ')}</Text><ProviderActions provider={p} />
  </View>;
  const groups = [
    { title: 'Professionals in Your Barangay', items: filtered.filter(p => p.location_priority === 1) },
    { title: 'Nearby Barangays', items: filtered.filter(p => p.location_priority === 2) },
    { title: 'Available Near You', items: filtered.filter(p => p.available) },
    { title: 'Top Rated Near You', items: filtered.filter(p => p.rating !== null && Number(p.review_count)>0).sort((a,b) => Number(b.rating)-Number(a.rating)) },
    { title: 'Recommended Services', items: filtered },
    { title: 'More Services in Your City', items: filtered.filter(p => p.location_priority === 3) },
    { title: 'Explore Nearby Municipalities', items: filtered.filter(p => p.location_priority === 4) },
  ];
  return <View style={{ gap: 20 }}>
    <View style={s.row}><TextInput accessibilityLabel="Search services" placeholder="Search motorcycle, aircon, cellphone..." value={query} maxLength={160}
      onChangeText={setQuery} style={s.search} /><Pressable accessibilityRole="button" accessibilityLabel="Discovery filters" onPress={() => setFiltersOpen(!filtersOpen)} style={s.icon}>
      <SlidersHorizontal size={22} color={C.primary} /></Pressable></View>
    {filtersOpen ? <View style={{ gap: 12 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.list}>{categories.map(([value,title]) => select(title, category === value, () => setCategory(value)))}</ScrollView>
      <Text style={s.name}>Search area</Text><View style={s.wrap}>
        {select('My Barangay',scope === 1,() => { setScope(1); setExpand(false); setRadius(null); })}
        {select('Nearby Barangays',scope === 2,() => { setScope(2); setExpand(false); setRadius(null); })}
        {select('Entire City',scope === 3 && !expand && radius === null,() => { setScope(3); setExpand(false); setRadius(null); })}
        {preferences.selected?.city.code === '1804527000' ? select('City Proper (Barangays 1-5)',scope === 4,() => { setScope(4); setExpand(false); setRadius(null); }) : null}
        {select('Nearby Municipalities',expand && radius === null,() => { setScope(0); setExpand(true); setRadius(null); })}
        {select('Custom Location',false,() => open())}
      </View><Text style={s.name}>Straight-line radius</Text><View style={s.wrap}>{[1,3,5,10,15,25].map(value => select(`${value} km`,radius === value,() => { setRadius(value); setExpand(true); setScope(0); }))}</View>
      {toggle('Available now',availableOnly,setAvailableOnly)}{toggle('Online professionals',onlineOnly,setOnlineOnly)}{toggle('Verified professionals',verifiedOnly,setVerifiedOnly)}
      {(__DEV__ || process.env.EXPO_PUBLIC_ENABLE_DEMO_DISCOVERY === 'true') ? toggle('Demo Providers (development/staging)',includeDemo,setIncludeDemo) : null}
      <View style={s.row}><TextInput accessibilityLabel="Minimum price PHP" placeholder="Min PHP" keyboardType="numeric" value={minPrice} onChangeText={setMinPrice} style={s.search} />
        <TextInput accessibilityLabel="Maximum price PHP" placeholder="Max PHP" keyboardType="numeric" value={maxPrice} onChangeText={setMaxPrice} style={s.search} /></View>
      <Text style={s.name}>Sort</Text><View style={s.wrap}>{['Recommended','Nearest first','Highest rated','Available first','Lowest price'].map(value => select(value,sort === value,() => setSort(value)))}</View>
    </View> : null}
    {!preferences.selected ? <View style={s.empty}><MapPin size={24} color={C.primary} /><Text style={s.heading}>Find professionals in your area</Text><Pressable style={s.button} onPress={() => open()}><Text style={s.white}>Select location</Text></Pressable></View> :
      loading ? <View style={s.row}><SkeletonLoader width="48%" height={240} /><SkeletonLoader width="48%" height={240} /></View> :
      error ? <View style={s.empty}><Text style={s.help}>{error}</Text><Pressable style={s.button} onPress={retry}><Text style={s.white}>Retry</Text></Pressable></View> :
      !filtered.length ? <View style={s.empty}><Text style={s.heading}>No matching professionals</Text><Text style={s.help}>{radius ? 'No eligible providers with reliable area coordinates are within this radius. Try Entire City.' : `No matching services cover ${areaLabel(preferences.selected)} with these filters.`}</Text></View> :
      discovery ? <><Text style={s.help}>{filtered.length} matching professionals</Text>{filtered.map(renderProvider)}</> :
      groups.filter(group => group.items.length).map(group => <View key={group.title} style={s.section}><Text style={s.heading}>{group.title}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.list}>{group.items.slice(0,10).map(renderProvider)}</ScrollView></View>)}
    {preferences.selected && !expand ? <Pressable accessibilityRole="button" style={s.button} onPress={() => { setExpand(true); setScope(0); setRadius(null); }}><Text style={s.white}>Expand Search Area</Text></Pressable> : null}
  </View>;
}
const s = StyleSheet.create({
  section: { gap: 12 },heading: { fontSize: 18,fontWeight: '800',color: C.darkNavy },row: { flexDirection: 'row',alignItems: 'center',gap: 10 },wrap: { flexDirection: 'row',flexWrap: 'wrap',gap: 8 },
  list: { gap: 12,paddingBottom: 4 },card: { width: 272,backgroundColor: C.white,borderWidth: 1,borderColor: C.border,borderRadius: 8,padding: 14,gap: 8 },fullCard: { width: '100%' },image: { width: '100%',height: 140,borderRadius: 6 },
  name: { fontSize: 15,fontWeight: '700',color: C.darkNavy },help: { fontSize: 13,color: C.secondaryText,lineHeight: 19 },available: { color: '#15803D',fontSize: 12,fontWeight: '600' },demo: { color: '#9A3412',fontSize: 12,fontWeight: '700' },
  empty: { paddingVertical: 20,gap: 12 },search: { flex: 1,minWidth: 0,minHeight: 48,borderWidth: 1,borderColor: C.border,borderRadius: 8,paddingHorizontal: 12,color: C.darkNavy,backgroundColor: C.white },icon: { width: 48,height: 48,alignItems: 'center',justifyContent: 'center' },
  button: { minHeight: 48,borderRadius: 8,backgroundColor: C.primary,justifyContent: 'center',alignItems: 'center',paddingHorizontal: 12 },white: { color: 'white',fontWeight: '600' },option: { minHeight: 40,paddingHorizontal: 12,paddingVertical: 10,borderWidth: 1,borderColor: C.border,borderRadius: 6,justifyContent: 'center' },selected: { backgroundColor: C.primary,borderColor: C.primary },
});
