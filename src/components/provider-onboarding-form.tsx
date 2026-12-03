import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { LocateFixed, MapPin, X } from 'lucide-react-native';
import { AdministrativeAreaField } from './administrative-area-field';
import { StoreMap } from './store-map';
import { areaKey, areaLabel } from '@/lib/service-area';
import { isStorePoint, providerCategories, providerOnboardingError } from '@/lib/provider-onboarding';
import type { ProviderOnboarding, StorePoint } from '@/lib/provider-onboarding';
import { FixNearColors as C } from '@/constants/theme';

export function ProviderOnboardingForm({ value, onChange, disabled = false }: {
  value: ProviderOnboarding; onChange: (value: ProviderOnboarding) => void; disabled?: boolean;
}) {
  const [step, setStep] = useState(0);
  const [areaTarget, setAreaTarget] = useState<'primary' | 'coverage' | null>(null);
  const [draftPoint, setDraftPoint] = useState<StorePoint | null>(value.store);
  const [latitude, setLatitude] = useState(value.store ? String(value.store.latitude) : '');
  const [longitude, setLongitude] = useState(value.store ? String(value.store.longitude) : '');
  const [gpsBusy, setGpsBusy] = useState(false);
  const [error, setError] = useState('');
  const gpsPending = useRef(false);
  const change = (fields: Partial<ProviderOnboarding>) => onChange({ ...value, ...fields });
  const selectPoint = (point: StorePoint) => {
    setDraftPoint(point); setLatitude(point.latitude.toFixed(6)); setLongitude(point.longitude.toFixed(6));
    change({ store: null }); setError('');
  };
  const field = (label: string, key: 'businessName' | 'description') => <View style={s.field}><Text style={s.label}>{label}</Text>
    <TextInput accessibilityLabel={label} value={value[key]} editable={!disabled} onChangeText={text => change({ [key]: text })}
      style={[s.input, key === 'description' && { minHeight: 90 }]} multiline={key === 'description'} maxLength={key === 'description' ? 2000 : 160} /></View>;
  const storeRequiredError = value.shopService && !value.store ? 'Confirm your public store pin, or select home service only.' : null;
  return <View style={s.container}>
    <Text style={s.heading}>Professional setup</Text>
    <View style={s.steps}>{['Business', 'Location', 'Coverage', 'Review'].map((label, index) => <Pressable key={label} disabled={disabled}
      onPress={() => { setStep(index); setAreaTarget(null); setError(''); }} style={[s.chip, step === index && s.selected]}><Text style={{ color: step === index ? 'white' : C.darkNavy }}>{index + 1}. {label}</Text></Pressable>)}</View>
    {step === 0 ? <>
      {field('Business or trade name', 'businessName')}
      <Text style={s.label}>Service category</Text><View style={s.steps}>{providerCategories.map(([code, label]) => <Pressable key={code} accessibilityRole="radio"
        accessibilityState={{ checked: value.category === code }} disabled={disabled} style={[s.chip, value.category === code && s.selected]} onPress={() => change({ category: code })}>
        <Text style={{ color: value.category === code ? 'white' : C.darkNavy }}>{label}</Text></Pressable>)}</View>
      {field('Service description', 'description')}
      <View style={s.row}><Text style={s.label}>Home service</Text><Switch disabled={disabled} value={value.homeService} onValueChange={homeService => change({ homeService })} /></View>
      <View style={s.row}><Text style={s.label}>Public store / workshop</Text><Switch disabled={disabled} value={value.shopService} onValueChange={shopService => change({ shopService, store: shopService ? value.store : null })} /></View>
    </> : null}
    {step === 1 ? <>
      <Text style={s.help}>Choose the administrative area you work from. Home-service professionals do not need to publish residential coordinates.</Text>
      <Pressable style={s.button} disabled={disabled} onPress={() => setAreaTarget('primary')}><MapPin color={C.primary} size={20} /><Text style={s.link}>{value.primaryArea ? areaLabel(value.primaryArea) : 'Select business service area'}</Text></Pressable>
      {value.shopService ? <>
        <Text style={s.help}>Only pinpoint a store or workshop you intend customers to visit. The confirmed store coordinates will be public.</Text>
        <Pressable style={s.button} disabled={disabled || gpsBusy} onPress={async () => {
          if (gpsPending.current) return;
          gpsPending.current = true; setGpsBusy(true); setError('');
          let timeout: ReturnType<typeof setTimeout> | undefined;
          try {
            const permission = await Location.requestForegroundPermissionsAsync();
            if (permission.status !== 'granted') throw new Error('Location permission was denied. Pinpoint your store manually.');
            const position = await Promise.race([
              Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
              new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('GPS took too long. Pinpoint your store manually.')), 20000); }),
            ]);
            const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
            if (!isStorePoint(point)) throw new Error('GPS returned invalid coordinates. Pinpoint your store manually.');
            selectPoint(point);
          } catch (err) { setError(err instanceof Error ? err.message : 'Could not locate your store. Use the map or coordinates.'); }
          finally { if (timeout) clearTimeout(timeout); gpsPending.current = false; setGpsBusy(false); }
        }}><LocateFixed color={C.primary} size={20} /><Text style={s.link}>{gpsBusy ? 'Locating store…' : 'Locate Me'}</Text>{gpsBusy ? <ActivityIndicator color={C.primary} /> : null}</Pressable>
        <Text style={s.label}>Pinpoint store location</Text>
        <StoreMap selected={draftPoint} onSelect={disabled ? undefined : selectPoint} />
        <Text style={s.help}>Tap the map to move the pin. Use zoom and pan controls to find your street, or enter coordinates.</Text>
        <View style={s.field}><Text style={s.label}>Latitude</Text><TextInput accessibilityLabel="Store latitude" style={s.input} keyboardType="numbers-and-punctuation" value={latitude} editable={!disabled} onChangeText={text => { setLatitude(text); change({ store: null }); }} /></View>
        <View style={s.field}><Text style={s.label}>Longitude</Text><TextInput accessibilityLabel="Store longitude" style={s.input} keyboardType="numbers-and-punctuation" value={longitude} editable={!disabled} onChangeText={text => { setLongitude(text); change({ store: null }); }} /></View>
        <Pressable style={s.button} disabled={disabled} onPress={() => {
          const point = { latitude: Number(latitude), longitude: Number(longitude) };
          if (!latitude.trim() || !longitude.trim() || !isStorePoint(point)) { setError('Enter valid latitude (−90 to 90) and longitude (−180 to 180).'); return; }
          setDraftPoint(point); change({ store: point }); setError('');
        }}><Text style={s.link}>{value.store ? 'Public store location confirmed' : 'Confirm public store location'}</Text></Pressable>
      </> : <Text style={s.help}>Home service only: no exact coordinates will be stored.</Text>}
    </> : null}
    {step === 2 ? <>
      <Text style={s.help}>Select the cities or barangays you actually serve. These are coverage areas, not customer addresses.</Text>
      {value.coverage.map(area => <View key={areaKey(area)} style={s.row}><Text style={[s.help, { flex: 1 }]}>{areaLabel(area)}</Text><Pressable disabled={disabled} accessibilityLabel={`Remove ${areaLabel(area)}`} style={s.button}
        onPress={() => change({ coverage: value.coverage.filter(item => areaKey(item) !== areaKey(area)) })}><X size={20} color={C.primary} /></Pressable></View>)}
      <Pressable disabled={disabled || value.coverage.length >= 30} style={s.button} onPress={() => setAreaTarget('coverage')}><Text style={s.link}>Select service coverage</Text></Pressable>
      {value.primaryArea ? <Pressable disabled={disabled} style={s.button} onPress={() => {
        const area = value.primaryArea!; change({ coverage: [...value.coverage.filter(item => areaKey(item) !== areaKey(area)), area].slice(0, 30) });
      }}><Text style={s.link}>Include business service area</Text></Pressable> : null}
    </> : null}
    {areaTarget ? <View style={s.area}><Text style={s.label}>{areaTarget === 'primary' ? 'Business service area' : 'Supported service area'}</Text>
      <AdministrativeAreaField onConfirm={area => {
        if (areaTarget === 'primary') change({ primaryArea: area });
        else change({ coverage: [...value.coverage.filter(item => areaKey(item) !== areaKey(area)), area].slice(0, 30) });
        setAreaTarget(null);
      }} /><Pressable style={s.button} onPress={() => setAreaTarget(null)}><Text style={s.link}>Cancel area selection</Text></Pressable></View> : null}
    {step === 3 ? <>
      <Text style={s.label}>{value.businessName || 'Business name required'}</Text>
      <Text style={s.help}>{providerCategories.find(([code]) => code === value.category)?.[1] || 'Select a category'}</Text>
      <Text style={s.help}>{value.description}</Text><Text style={s.help}>{[value.homeService && 'Home service', value.shopService && 'Store service'].filter(Boolean).join(' · ')}</Text>
      <Text style={s.help}>Business area: {areaLabel(value.primaryArea)}</Text>
      <Text style={s.help}>Coverage: {value.coverage.map(areaLabel).join('; ') || 'None selected'}</Text>
      <Text style={s.help}>{value.shopService ? value.store ? `Public store: ${value.store.latitude.toFixed(6)}, ${value.store.longitude.toFixed(6)}` : 'Store location is not confirmed' : 'No residential coordinates collected'}</Text>
      <Text style={s.help}>Your business requires approval before it appears publicly. Add an actual service after account setup.</Text>
      {providerOnboardingError(value) ? <Text style={s.error}>{providerOnboardingError(value)}</Text> : <Text style={s.link}>Business information is ready.</Text>}
    </> : null}
    {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
    <View style={s.row}>
      {step > 0 ? <Pressable disabled={disabled} style={s.button} onPress={() => { setStep(step - 1); setAreaTarget(null); setError(''); }}><Text style={s.link}>Back</Text></Pressable> : null}
      {step < 3 ? <Pressable disabled={disabled} style={s.button} onPress={() => {
        const message = step === 0 ? (!value.businessName.trim() || !value.category || !value.description.trim() || (!value.homeService && !value.shopService) ? 'Complete the business name, category, description, and service type.' : null)
          : step === 1 ? (!value.primaryArea ? 'Confirm your business service area.' : storeRequiredError) : !value.coverage.length ? 'Select at least one supported service area.' : null;
        if (message) { setError(message); return; } setError(''); setAreaTarget(null); setStep(step + 1);
      }}><Text style={s.link}>Next</Text></Pressable> : null}
    </View>
  </View>;
}
const s = StyleSheet.create({
  container: { gap: 14, marginVertical: 12 }, heading: { fontSize: 20, color: C.darkNavy, fontWeight: '800' },
  label: { fontSize: 14, color: C.darkNavy, fontWeight: '600' }, help: { color: C.secondaryText, lineHeight: 21 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { minHeight: 44, padding: 10, borderWidth: 1, borderColor: C.border, borderRadius: 10, justifyContent: 'center' },
  selected: { backgroundColor: C.primary, borderColor: C.primary }, input: { minHeight: 48, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 12, color: C.darkNavy, backgroundColor: C.white },
  field: { gap: 6 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  button: { minHeight: 48, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }, link: { color: C.primary, fontWeight: '600' },
  error: { color: '#B91C1C', lineHeight: 21 }, area: { padding: 12, borderWidth: 1, borderColor: C.border, borderRadius: 12, gap: 10 },
});
