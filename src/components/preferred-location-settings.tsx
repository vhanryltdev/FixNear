import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, MapPin, Plus, X } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuth';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { areaKey, areaLabel, sanitizeArea } from '@/lib/service-area';
import type { ServiceArea } from '@/lib/service-area';
import { supabase } from '@/lib/supabase';
import { FixNearColors as C } from '@/constants/theme';

export function PreferredLocationSettings() {
  const { profile, user } = useAuth();
  const location = usePreferredLocation();
  const [resource, setResource] = useState<{ key: string; areas: ServiceArea[] }>({ key: '', areas: [] });
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(false);
  const providerId = profile?.account_type === 'Service Provider' ? user?.id : undefined;
  const resourceKey = `${providerId}:${location.revision}`;
  const loading = !!providerId && resource.key !== resourceKey;
  const areas = resource.key === resourceKey ? resource.areas : [];
  useEffect(() => {
    let active = true;
    if (!providerId) return;
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.from('provider_details').select('service_areas')
          .eq('user_id', providerId).abortSignal(controller.signal).maybeSingle();
        if (queryError) throw queryError;
        if (active) { setResource({ key: resourceKey, areas: Array.isArray(data?.service_areas)
          ? data.service_areas.map(sanitizeArea).filter((area: ServiceArea | null): area is ServiceArea => area !== null) : [] }); setError(''); }
      } catch { if (active) { setResource({ key: resourceKey, areas: [] }); setError('Could not load service coverage. Check that the location migration has been applied.'); } }
      finally { clearTimeout(timer); }
    })();
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [providerId, resourceKey]);
  return <View style={s.card}>
    <Pressable accessibilityRole="button" style={s.row} onPress={() => location.open()}>
      <MapPin size={22} color={C.primary} /><View style={{ flex: 1 }}><Text style={s.title}>Preferred Location</Text>
        <Text style={s.help}>{areaLabel(location.preferences.selected)}</Text></View><ChevronRight size={20} color={C.secondaryText} />
    </Pressable>
    {providerId ? <View style={{ gap: 10 }}>
      <Text style={s.title}>Your supported service areas</Text><Text style={s.help}>Customers can discover you in these areas. Your private home address is not needed.</Text>
      {loading ? <ActivityIndicator color={C.primary} /> : null}
      {error ? <View><Text style={s.error}>{error}</Text><Pressable style={s.row} onPress={location.refresh}><Text style={s.link}>Retry coverage</Text></Pressable></View> : null}
      {!loading && !error && !areas.length ? <Text style={s.help}>Add your first service area to appear in nearby discovery.</Text> : null}
      {areas.map(area => <View key={areaKey(area)} style={s.row}><Text style={[s.help, { flex: 1 }]}>{areaLabel(area)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove coverage for ${areaLabel(area)}`} disabled={removing} style={s.remove} onPress={async () => {
          if (removing) return; setRemoving(true); setError('');
          const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
          try { const { error: removeError } = await supabase.rpc('remove_my_service_area', { p_code: areaKey(area) }).abortSignal(controller.signal);
            if (removeError) throw removeError; location.refresh();
          } catch { setError('Could not remove that service area. Please retry.'); }
          finally { clearTimeout(timer); setRemoving(false); }
        }}><X size={20} color={C.secondaryText} /></Pressable></View>)}
      <Pressable accessibilityRole="button" style={s.row} disabled={removing || loading} onPress={() => location.open(false, 'coverage')}>
        <Plus size={20} color={C.primary} /><Text style={s.link}>Add service area</Text>
      </Pressable>
    </View> : null}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, gap: 16 },
  row: { flexDirection: 'row', minHeight: 48, alignItems: 'center', gap: 10 }, title: { color: C.darkNavy, fontSize: 15, fontWeight: '700' },
  help: { color: C.secondaryText, fontSize: 13, lineHeight: 20 }, link: { color: C.primary, fontWeight: '700' },
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, error: { color: '#B91C1C', fontSize: 13 },
});
