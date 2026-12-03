import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SearchSelect } from '@/components/location-picker';
import { administrativeAreas, loadArea, regions } from '@/lib/psgc';
import type { AreaData } from '@/lib/psgc';
import { sanitizeArea } from '@/lib/service-area';
import type { ServiceArea } from '@/lib/service-area';
import { FixNearColors as C } from '@/constants/theme';

export function AdministrativeAreaField({ onConfirm }: { onConfirm: (area: ServiceArea) => void }) {
  const [draft, setDraft] = useState<Partial<ServiceArea>>({});
  const [resource, setResource] = useState<{ code: string; data: AreaData } | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    if (!draft.areaCode) return;
    void loadArea(draft.areaCode).then(data => { if (active) { setResource({ code: data.code, data }); setError(''); } })
      .catch(() => { if (active) setError('Could not load location records. Check your connection and retry.'); });
    return () => { active = false; };
  }, [draft.areaCode, attempt]);
  const data = resource && resource.code === draft.areaCode ? resource.data : null;
  const region = regions.find(item => item.code === draft.region?.code);
  const areas = region ? administrativeAreas(region) : [];
  const city = data?.cities.find(item => item.code === draft.city?.code);
  const selected = sanitizeArea({ ...draft, barangay: draft.barangay || null });
  const valid = selected && city && (!selected.barangay || city.barangays.some(item => item[0] === selected.barangay?.code));
  return <View style={{ gap: 12 }}>
    <SearchSelect label="Region" options={regions} selected={draft.region} onSelect={region => { setDraft({ region }); setError(''); }} />
    <SearchSelect label="Province or independent city" options={areas} selected={areas.find(area => area.code === draft.areaCode)} disabled={!region}
      onSelect={place => { const area = areas.find(item => item.code === place.code); if (area) setDraft({ region, province: area.independent ? null : place, areaCode: place.code, city: area.independent ? place : undefined, barangay: null }); }} />
    {draft.areaCode && !data && !error ? <ActivityIndicator color={C.primary} /> : null}
    <SearchSelect label="City or municipality" options={data?.cities || []} selected={draft.city} disabled={!data}
      onSelect={city => setDraft(value => ({ ...value, city, barangay: null }))} />
    <SearchSelect label="Barangay (optional: entire city)" options={city?.barangays.map(item => ({ code: item[0], name: item[1] })) || []}
      selected={draft.barangay} disabled={!city} onSelect={barangay => setDraft(value => ({ ...value, barangay }))} />
    {draft.barangay ? <Pressable onPress={() => setDraft(value => ({ ...value, barangay: null }))}><Text style={{ color: C.primary, paddingVertical: 12 }}>Use entire city</Text></Pressable> : null}
    {error ? <Pressable onPress={() => { setError(''); setAttempt(value => value + 1); }}><Text accessibilityRole="alert" style={{ color: '#B91C1C' }}>{error}</Text></Pressable> : null}
    <Pressable accessibilityRole="button" disabled={!valid} style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: C.primary, opacity: valid ? 1 : 0.45 }}
      onPress={() => { if (valid && selected) onConfirm(selected); }}><Text style={{ color: 'white', fontWeight: '700' }}>Confirm service area</Text></Pressable>
  </View>;
}
