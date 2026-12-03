import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Check, ChevronDown, LocateFixed, MapPin, Search, Star, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { FixNearColors as C } from '@/constants/theme';
import { administrativeAreas, loadArea, regions, resolveAddress } from '@/lib/psgc';
import type { AreaData, AdministrativeArea } from '@/lib/psgc';
import { areaKey, areaLabel, sanitizeArea } from '@/lib/service-area';
import type { Place, ServiceArea } from '@/lib/service-area';
import { detectLocation } from '@/lib/location-detection';

export function SearchSelect({ label, options, selected, onSelect, disabled = false }: {
  label: string; options: Place[]; selected?: Place | null; onSelect: (place: Place) => void; disabled?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const filtered = options.filter(item => item.name.toLowerCase().includes(query.toLowerCase()));
  return <View style={s.field}>
    <Text style={s.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${selected?.name || 'Select'}`}
      accessibilityState={{ expanded, disabled }} disabled={disabled}
      style={[s.select, disabled && s.disabled]} onPress={() => setExpanded(value => !value)}>
      <Text style={s.value}>{selected?.name || `Select ${label.toLowerCase()}`}</Text><ChevronDown size={18} color={C.secondaryText} />
    </Pressable>
    {expanded && !disabled ? <View style={s.options}>
      <View style={s.search}><Search size={17} color={C.secondaryText} /><TextInput style={s.input}
        accessibilityLabel={`Search ${label}`} placeholder={`Search ${label.toLowerCase()}...`} value={query} onChangeText={setQuery} autoCapitalize="none" /></View>
      <ScrollView nestedScrollEnabled style={{ maxHeight: 220 }} keyboardShouldPersistTaps="handled">
        {filtered.map(item => <Pressable key={item.code} accessibilityRole="button" style={s.option}
          onPress={() => { onSelect(item); setExpanded(false); setQuery(''); }}>
          <Text style={s.value}>{item.name}</Text>{item.code === selected?.code ? <Check size={18} color={C.primary} /> : null}
        </Pressable>)}
        {!filtered.length ? <Text style={s.help}>No matching locations.</Text> : null}
      </ScrollView>
    </View> : null}
  </View>;
}

export function LocationPicker() {
  const state = usePreferredLocation();
  return state.visible ? <LocationPickerContent /> : null;
}
function LocationPickerContent() {
  const state = usePreferredLocation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheet = Platform.OS !== 'web' || width < 768;
  const [draft, setDraft] = useState<Partial<ServiceArea>>(() => state.mode === 'preference' ? state.preferences.selected || {} : {});
  const [resource, setResource] = useState<{ key: string; data: AreaData | null }>({ key: '', data: null });
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saveArea, setSaveArea] = useState(false);
  const [search, setSearch] = useState('');
  const [retry, setRetry] = useState(0);
  const resourceKey = `${draft.areaCode || ''}:${retry}`;
  const data = resource.key === resourceKey ? resource.data : null;
  const loading = !!draft.areaCode && resource.key !== resourceKey;
  const gps = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const [rotation] = useState(() => new Animated.Value(0));
  const [reducedMotion, setReducedMotion] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReducedMotion);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!detecting || reducedMotion) return;
    const animation = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 1300, useNativeDriver: true }));
    animation.start(); return () => { animation.stop(); rotation.setValue(0); };
  }, [detecting, reducedMotion, rotation]);

  const locate = useCallback(async () => {
    if (busy.current) return;
    busy.current = true; setDetecting(true); setError(''); setNotice('');
    const controller = new AbortController(); gps.current = controller;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const resolved = await Promise.race([
        detectLocation(controller.signal).then(hints => resolveAddress(hints)),
        new Promise<never>((_, reject) => { timeout = setTimeout(() => {
          controller.abort(); reject(new Error('Location detection took too long. Retry or select your area manually.'));
        }, 25000); }),
      ]);
      if (controller.signal.aborted) return;
      setDraft(resolved);
      setNotice(resolved.city ? `Detected ${areaLabel(resolved as ServiceArea)}. Review the fields before confirming.`
        : 'GPS found your location, but its administrative names could not all be matched. Please select the missing fields.');
    } catch (err: unknown) {
      if (gps.current === controller) setError(err instanceof Error ? err.message : 'Location unavailable. Choose your area manually.');
    } finally {
      if (timeout) clearTimeout(timeout);
      if (gps.current === controller) { busy.current = false; setDetecting(false); }
    }
  }, []);

  useEffect(() => {
    if (!state.locateOnOpen) return;
    const timer = setTimeout(() => void locate(), 0);
    return () => clearTimeout(timer);
  }, [state.locateOnOpen, locate]);
  useEffect(() => () => { gps.current?.abort(); gps.current = null; }, []);

  useEffect(() => {
    let active = true;
    if (!draft.areaCode) return;
    void loadArea(draft.areaCode).then(value => { if (active) setResource({ key: resourceKey, data: value }); })
      .catch(() => { if (active) { setResource({ key: resourceKey, data: null }); setError('Could not load location records. Check your connection and tap Retry.'); } });
    return () => { active = false; };
  }, [draft.areaCode, resourceKey]);
  const region = regions.find(r => r.code === draft.region?.code);
  const areas = React.useMemo(() => region ? administrativeAreas(region) : [], [region]);
  const cities = React.useMemo(() => data?.cities.map(c => ({ code: c.code, name: c.name })) || [], [data]);
  const barangays = React.useMemo(() => data?.cities.find(c => c.code === draft.city?.code)?.barangays
    .map(b => ({ code: b[0], name: b[2] ? `${b[1]} (${b[2]})` : b[1] })) || [], [data, draft.city?.code]);
  const selectArea = (area: AdministrativeArea, parent: Place) => {
    setDraft({ region: parent, province: area.independent ? null : area, areaCode: area.code,
      city: area.independent ? { code: area.code, name: area.name } : undefined, barangay: null }); setError('');
  };
  const suggestions = search.trim().length >= 2 ? regions.flatMap(r => administrativeAreas(r)
    .filter(a => a.name.toLowerCase().includes(search.trim().toLowerCase())).map(a => ({ region: r, area: a }))).slice(0, 12) : [];
  const candidate = sanitizeArea({ ...draft, barangay: draft.barangay || null });
  const canConfirm = !!candidate && data?.code === candidate.areaCode &&
    data.cities.some(city => city.code === candidate.city.code &&
      (!candidate.barangay || city.barangays.some(b => b[0] === candidate.barangay?.code)));
  return <Modal visible={state.visible} transparent animationType={reducedMotion ? 'none' : 'slide'} onRequestClose={() => { if (!saving) state.close(); }}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.overlay, sheet && s.sheetOverlay]}>
      <View accessibilityViewIsModal style={[s.panel, sheet && s.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={s.header}><MapPin size={24} color={C.primary} /><View style={{ flex: 1 }}>
          <Text style={s.heading}>{state.mode === 'coverage' ? 'Add service coverage' : 'Preferred Location'}</Text>
          <Text style={s.help}>Find services in your barangay or city</Text></View>
          <Pressable style={s.iconButton} accessibilityLabel="Close preferred location" disabled={saving} onPress={state.close}><X size={22} color={C.darkNavy} /></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
          <Text style={s.help}>Locate Me uses GPS once to identify your service area. {Platform.OS === 'web' ? 'Your browser shares this position with BigDataCloud to identify the area. ' : ''}Only area names and codes are saved, not your coordinates or home address.</Text>
          <Pressable style={s.locate} accessibilityRole="button" disabled={detecting || saving || !state.ready} onPress={() => void locate()}>
            <Animated.View style={{ transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}><LocateFixed size={21} color={C.primary} /></Animated.View>
            <Text style={s.locateText}>{detecting ? 'Detecting your location...' : 'Use Current Location'}</Text>
            {detecting ? <ActivityIndicator color={C.primary} /> : null}
          </Pressable>
          {notice ? <Text accessibilityLiveRegion="polite" style={s.help}>{notice}</Text> : null}
          {error || state.error ? <View style={s.errorBox}><Text accessibilityLiveRegion="polite" style={s.error}>{error || state.error}</Text>
            <Pressable accessibilityRole="button" style={s.option} disabled={detecting || loading || saving} onPress={() => { setError(''); setRetry(n => n + 1); void locate(); }}><Text style={s.locateText}>Retry Locate Me</Text></Pressable>
            <Pressable accessibilityRole="button" style={s.option} disabled={loading || saving} onPress={() => { setError(''); setRetry(n => n + 1); }}><Text style={s.locateText}>Retry location records / select manually</Text></Pressable></View> : null}
          <View style={s.search}><Search size={19} color={C.secondaryText} /><TextInput accessibilityLabel="Search location" placeholder="Search province or independent city" style={s.input} value={search} onChangeText={setSearch} editable={!detecting && !saving} /></View>
          {suggestions.map(item => <Pressable key={item.area.code} style={s.option} disabled={detecting || saving} onPress={() => { selectArea(item.area, item.region); setSearch(''); }}><Text style={s.value}>{item.area.name}, {item.region.name}</Text></Pressable>)}
          {search.trim().length >= 2 && !suggestions.length ? <Text style={s.help}>No province or independent city found. Use the fields below to search cities and barangays within their area.</Text> : null}
          <SearchSelect label="Region" options={regions} selected={draft.region} disabled={detecting || saving}
            onSelect={place => { setDraft({ region: place }); setError(''); }} />
          <SearchSelect key={`area:${draft.region?.code}`} label="Province or independent city" options={areas} selected={areas.find(a => a.code === draft.areaCode)} disabled={!region || detecting || saving}
            onSelect={place => { const area = areas.find(a => a.code === place.code); if (area && region) selectArea(area, region); }} />
          {loading ? <View style={s.row}><ActivityIndicator color={C.primary} /><Text style={s.help}>Loading location records...</Text></View> : null}
          <SearchSelect key={`city:${draft.areaCode}`} label="City or municipality" options={cities} selected={draft.city} disabled={!data || loading || detecting || saving}
            onSelect={city => setDraft(previous => ({ ...previous, city, barangay: null }))} />
          <SearchSelect key={`barangay:${draft.city?.code}`} label="Barangay (optional)" options={barangays} selected={draft.barangay} disabled={!draft.city || loading || detecting || saving}
            onSelect={barangay => setDraft(previous => ({ ...previous, barangay }))} />
          {draft.barangay ? <Pressable style={s.option} disabled={saving || detecting} onPress={() => setDraft(previous => ({ ...previous, barangay: null }))}><Text style={s.locateText}>Use the entire city or municipality</Text></Pressable> : null}
          {state.mode === 'preference' ? <>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: saveArea }} style={s.option} disabled={saving} onPress={() => setSaveArea(v => !v)}>
              <Star size={19} color={C.primary} fill={saveArea ? C.primary : 'transparent'} /><Text style={s.value}>Save this service area</Text>
            </Pressable>
            {[{ heading: 'Recently selected locations', items: state.preferences.recent }, { heading: 'Saved service areas', items: state.preferences.saved }].map(group => <View key={group.heading} style={s.field}>
              <Text style={s.label}>{group.heading}</Text>{!group.items.length ? <Text style={s.help}>No locations yet.</Text> : null}
              {group.items.map(item => <View key={areaKey(item)} style={s.row}>
                <Pressable style={[s.option, { flex: 1 }]} disabled={saving || detecting} onPress={() => { setDraft(item); setNotice('Review this area and tap Confirm Location.'); }}><MapPin size={17} color={C.primary} /><Text style={s.value}>{areaLabel(item)}</Text></Pressable>
                {group.heading === 'Saved service areas' ? <Pressable accessibilityLabel={`Remove saved ${areaLabel(item)}`} style={s.iconButton} disabled={saving} onPress={async () => {
                  setSaving(true); try { await state.removeSaved(areaKey(item)); } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Unable to remove area.'); } finally { setSaving(false); }
                }}><X size={18} color={C.secondaryText} /></Pressable> : null}
              </View>)}
            </View>)}
          </> : <Text style={s.help}>Choose a city for citywide coverage, or a barangay for a smaller service area. You can add multiple areas from profile settings.</Text>}
          <Text style={s.attribution}>Philippine Statistics Authority PSGC · 2026-Q2 dataset</Text>
        </ScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel="Confirm Location" disabled={!canConfirm || detecting || loading || saving || !state.ready}
          style={[s.confirm, (!canConfirm || detecting || loading || saving || !state.ready) && s.disabled]} onPress={async () => {
            if (!candidate || !canConfirm || saving) return; setSaving(true); setError('');
            try { await state.confirm(candidate, saveArea); } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Unable to save location. Please retry.'); } finally { setSaving(false); }
          }}>{saving ? <ActivityIndicator color="white" /> : <Text style={s.confirmText}>{state.mode === 'coverage' ? 'Add Service Area' : 'Confirm Location'}</Text>}</Pressable>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheetOverlay: { justifyContent: 'flex-end', padding: 0 }, panel: { width: '100%', maxWidth: 560, maxHeight: '90%', backgroundColor: C.white, borderRadius: 24, padding: 20 },
  sheet: { maxWidth: 700, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12 }, heading: { fontSize: 20, fontWeight: '800', color: C.darkNavy },
  content: { gap: 16, paddingBottom: 20 }, row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  help: { fontSize: 13, color: C.secondaryText, lineHeight: 20 }, label: { fontSize: 13, fontWeight: '700', color: C.darkNavy },
  value: { fontSize: 14, color: C.darkNavy, flex: 1 }, field: { gap: 7 },
  select: { borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  options: { borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 8 },
  option: { minHeight: 48, flexDirection: 'row', gap: 10, alignItems: 'center', padding: 8 },
  search: { borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minHeight: 48, color: C.darkNavy, fontSize: 14 },
  locate: { backgroundColor: C.primaryMuted, borderRadius: 12, padding: 14, minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10 },
  locateText: { color: C.primary, fontWeight: '700', fontSize: 14 }, iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  confirm: { borderRadius: 12, backgroundColor: C.primary, minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  confirmText: { color: 'white', fontSize: 15, fontWeight: '700' }, disabled: { opacity: 0.45 },
  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12 }, error: { color: '#B91C1C', lineHeight: 20 },
  attribution: { color: C.secondaryText, fontSize: 11 },
});
