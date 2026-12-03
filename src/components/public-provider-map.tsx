import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { StoreMap } from './store-map';
import type { StoreMarker } from './store-map';
import { isStorePoint } from '@/lib/provider-onboarding';
import { FixNearColors as C } from '@/constants/theme';

export function PublicProviderMap() {
  const [resource, setResource] = useState<{ markers: StoreMarker[]; loading: boolean; error: string }>({ markers: [], loading: true, error: '' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
    void (async () => {
      try {
        const { data, error } = await supabase.rpc('public_provider_stores').abortSignal(controller.signal);
        if (error) throw error;
        const rows = (data || []) as { id: string; name: string; latitude: number; longitude: number }[];
        if (active) setResource({ markers: rows.filter(isStorePoint).map(row => ({ id: row.id, name: row.name, point: { latitude: row.latitude, longitude: row.longitude } })), loading: false, error: '' });
      } catch { if (active) setResource({ markers: [], loading: false, error: 'Public store locations could not load. Check the provider registration migration and retry.' }); }
      finally { clearTimeout(timer); }
    })();
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [attempt]);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase.channel('public-provider-store-map');
    for (const table of ['profiles', 'provider_details', 'services']) channel.on('postgres_changes', { schema: 'public', table, event: '*' }, () => {
      clearTimeout(timer); timer = setTimeout(retry, 400);
    });
    channel.subscribe();
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [retry]);
  if (!isSupabaseConfigured) return null;
  return <View style={{ gap: 12, marginBottom: 20 }}>
    <Text style={{ fontSize: 20, fontWeight: '700', color: C.darkNavy }}>Professionals and public stores</Text>
    <Text style={{ color: C.secondaryText }}>Store pins are confirmed public businesses. Home-service pins show reviewed administrative-area centers, labelled approximate, when available. Residential coordinates are never shown.</Text>
    {resource.loading ? <ActivityIndicator color={C.primary} /> : resource.error ? <Text accessibilityRole="alert" style={{ color: '#B91C1C' }}>{resource.error}</Text> : resource.markers.length ?
      <StoreMap key={resource.markers[0]?.id} markers={resource.markers} onMarkerPress={marker => router.push({ pathname: '/providers/[id]', params: { id: marker.id } })} /> :
      <Text style={{ color: C.secondaryText }}>No approved professionals with available services and reliable map locations are listed yet. Home-service professionals can still appear in service-area discovery.</Text>}
    <Pressable accessibilityRole="button" onPress={retry} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: C.primary }}>Refresh public stores</Text></Pressable>
  </View>;
}
