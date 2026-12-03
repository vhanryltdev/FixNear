import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { NearbyProfessional } from '@/hooks/use-nearby-professionals';
import { ProviderActions } from './provider-actions';
import { UserAvatar } from './ui/UserAvatar';
import { areaLabel, sanitizeArea } from '@/lib/service-area';
import { usePresence } from '@/contexts/PresenceContext';
import { FixNearColors as C } from '@/constants/theme';

interface PublicReview { id: string; rating: number; comment: string | null; created_at: string }
interface PublicPost { id: string; title: string; description: string | null; image_url: string }
export function PublicProviderProfile({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const { isUserOnline } = usePresence();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ id: string; provider: NearbyProfessional | null; reviews: PublicReview[]; posts: PublicPost[]; error: string }>({ id: '', provider: null, reviews: [], posts: [], error: '' });
  useEffect(() => {
    let active = true;
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 15000);
    void (async () => {
      try {
        if (!isSupabaseConfigured) throw new Error('Public profiles require a configured Supabase connection.');
        const [p, d, services, reviews, posts, stats] = await Promise.all([
          supabase.from('profiles').select('id,first_name,last_name,avatar_url,is_verified,is_available').eq('id', id).eq('account_type', 'Service Provider').eq('is_suspended', false).abortSignal(controller.signal).maybeSingle(),
          supabase.from('provider_details').select('specialization,description,primary_service_area,service_areas,is_demo,is_available_now').eq('user_id', id).eq('approval_status', 'approved').eq('is_demo', false).abortSignal(controller.signal).maybeSingle(),
          supabase.from('services').select('id,title,price,category_id,image_url,availability_status').eq('provider_id', id).order('created_at', { ascending: false }).limit(100).abortSignal(controller.signal),
          supabase.from('reviews').select('id,rating,comment,created_at').eq('provider_id', id).order('created_at', { ascending: false }).limit(50).abortSignal(controller.signal),
          supabase.from('portfolio_posts').select('id,title,description,image_url').eq('provider_id', id).order('created_at', { ascending: false }).limit(50).abortSignal(controller.signal),
          supabase.rpc('provider_public_statistics', { p_id: id }).abortSignal(controller.signal),
        ]);
        for (const response of [p, d, services, reviews, posts, stats]) if (response.error) throw response.error;
        if (!p.data || !d.data) throw new Error('This professional is unavailable or has not been approved for public listing.');
        const statistics = stats.data?.[0];
        if (!statistics) throw new Error('Public professional statistics are unavailable.');
        const provider: NearbyProfessional = { id: p.data.id, name: `${p.data.first_name} ${p.data.last_name}`.trim(),
          avatar_url: p.data.avatar_url, specialization: d.data.specialization, is_verified: p.data.is_verified,
          available: p.data.is_available === true && d.data.is_available_now === true,
          rating: statistics.rating === null ? null : Number(statistics.rating), review_count: Number(statistics.review_count),
          services: services.data || [], primary_service_area: sanitizeArea(d.data.primary_service_area),
          service_areas: (d.data.service_areas || []).map(sanitizeArea).filter((area: ReturnType<typeof sanitizeArea>) => area !== null),
          is_demo: d.data.is_demo, description: d.data.description, distance_km: null,
          location_priority: 0, completed_jobs: Number(statistics.completed_jobs) };
        if (active) setResult({ id, provider, reviews: reviews.data || [], posts: posts.data || [], error: '' });
      } catch (err) {
        const message = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String(err.message) : 'Could not load this professional. Please retry.';
        if (active) setResult({ id, provider: null, reviews: [], posts: [], error: message });
      } finally { clearTimeout(timer); }
    })();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [id, attempt]);
  const provider = result.id === id ? result.provider : null;
  return <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 30, gap: 16, maxWidth: 900, width: '100%', alignSelf: 'center' }}>
    <Pressable style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => router.canGoBack() ? router.back() : router.replace('/explore')}><Text style={{ color: C.primary }}>Back</Text></Pressable>
    {result.id !== id ? <ActivityIndicator color={C.primary} /> : result.error ? <>
      <Text accessibilityRole="alert" style={{ color: '#B91C1C' }}>{result.error}</Text><Pressable onPress={() => setAttempt(value => value + 1)}><Text style={{ color: C.primary, paddingVertical: 12 }}>Retry</Text></Pressable>
    </> : provider ? <>
      <UserAvatar size={80} url={provider.avatar_url} name={provider.name} /><Text style={{ fontSize: 26, fontWeight: '800', color: C.darkNavy }}>{provider.name}</Text>
      {provider.is_verified ? <Text style={{ color: C.primary }}>Verified professional</Text> : null}
      {isUserOnline(provider.id) ? <Text style={{ color: '#15803D' }}>Online now</Text> : null}
      <Text>{provider.specialization}</Text><Text>{provider.available ? 'Accepting bookings' : 'Not accepting new bookings'}</Text>
      <Text>{provider.review_count ? `${provider.rating?.toFixed(1)} · ${provider.review_count} reviews` : 'No reviews yet'}</Text>
      <Text>{provider.completed_jobs} completed jobs</Text><Text>{provider.description}</Text>
      <Text>Coverage: {provider.service_areas.map(areaLabel).join('; ') || 'No coverage published'}</Text>
      <ProviderActions provider={provider} />
      <Text style={{ fontSize: 20, fontWeight: '700' }}>Services</Text>
      {!provider.services.length ? <Text>No services published yet.</Text> : provider.services.map(service => <View key={service.id} style={{ gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.border }}>
        <Text style={{ fontWeight: '700' }}>{service.title}</Text><Text>PHP {Number(service.price).toFixed(2)} · {service.availability_status}</Text>
        <Pressable disabled={!provider.available || service.availability_status !== 'available'} style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => router.push({ pathname: '/book', params: { providerId: id, providerName: provider.name, serviceId: service.id, serviceName: service.title, price: String(service.price), category: service.category_id } })}><Text style={{ color: C.primary }}>Book this service</Text></Pressable>
      </View>)}
      <Text style={{ fontSize: 20, fontWeight: '700' }}>Portfolio</Text>
      {!result.posts.length ? <Text>No portfolio posts yet.</Text> : result.posts.map(post => <View key={post.id} style={{ gap: 8 }}><Text style={{ fontWeight: '700' }}>{post.title}</Text><Image source={{ uri: post.image_url }} style={{ height: 220, width: '100%', borderRadius: 12 }} /><Text>{post.description}</Text></View>)}
      <Text style={{ fontSize: 20, fontWeight: '700' }}>Recent reviews</Text>
      {!result.reviews.length ? <Text>No reviews yet.</Text> : result.reviews.map(review => <View key={review.id} style={{ gap: 6, paddingVertical: 10 }}><Text>{review.rating}/5 · {new Date(review.created_at).toLocaleDateString()}</Text><Text>{review.comment || 'No written comment.'}</Text></View>)}
    </> : null}
  </ScrollView>;
}
