import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { NearbyProfessional } from '@/hooks/use-nearby-professionals';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { FixNearColors as C } from '@/constants/theme';

export function ProviderActions({ provider }: { provider: NearbyProfessional }) {
  const { user, profile, isConfigured } = useAuth();
  const [favorite, setFavorite] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const service = provider.services.find(item => item.availability_status === 'available');
  useEffect(() => {
    let active = true;
    setFavorite(false);
    if (user && isConfigured) void supabase.from('favorites').select('id')
      .eq('customer_id', user.id).eq('provider_id', provider.id).maybeSingle()
      .then(({ data, error: queryError }) => {
        if (active) { setFavorite(!!data); setError(queryError?.message || ''); }
      });
    return () => { active = false; };
  }, [user, isConfigured, provider.id]);
  const requireAccount = () => {
    if (!user || !profile) { router.push('/profile'); return false; }
    return true;
  };
  return <View style={{ gap: 8 }}>
    <View style={styles.row}>
      <Pressable style={styles.button} onPress={() => router.push({ pathname: '/providers/[id]', params: { id: provider.id } })}><Text style={styles.text}>View Profile</Text></Pressable>
      <Pressable style={styles.button} disabled={busy} onPress={async () => {
        if (saving.current || !requireAccount() || !user) return;
        saving.current = true; setBusy(true); setError('');
        try {
          const result = favorite
            ? await supabase.from('favorites').delete().eq('customer_id', user.id).eq('provider_id', provider.id)
            : await supabase.from('favorites').upsert({ customer_id: user.id, provider_id: provider.id }, { onConflict: 'customer_id,provider_id', ignoreDuplicates: true });
          if (result.error) throw result.error;
          setFavorite(!favorite);
        } catch (err) { setError(err instanceof Error ? err.message : 'Could not save favorite. Please retry.'); }
        finally { saving.current = false; setBusy(false); }
      }}><Text style={styles.text}>{favorite ? 'Saved' : 'Favorite'}</Text></Pressable>
      <Pressable style={styles.button} onPress={() => {
        if (requireAccount()) router.push({ pathname: '/messages', params: { providerId: provider.id, providerName: provider.name } });
      }}><Text style={styles.text}>Message</Text></Pressable>
      <Pressable style={styles.button} disabled={!provider.available || !service} onPress={() => {
        if (!requireAccount() || !service) return;
        router.push({ pathname: '/book', params: { providerId: provider.id, providerName: provider.name,
          serviceId: service.id, serviceName: service.title, category: service.category_id,
          price: String(service.price), ...(service.image_url ? { imageUrl: service.image_url } : {}) } });
      }}><Text style={styles.text}>{provider.available && service ? 'Book' : 'Unavailable'}</Text></Pressable>
    </View>
    {error ? <Text accessibilityLiveRegion="polite" style={{ color: '#B91C1C' }}>{error}</Text> : null}
  </View>;
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: C.border, borderRadius: 8 },
  text: { color: C.primary, fontWeight: '600' },
});
