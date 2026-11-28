import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ServiceArea } from '@/lib/service-area';

export interface NearbyService { id: string; title: string; price: number; category_id: string; image_url: string | null; availability_status: string }
export interface NearbyProfessional {
  id: string; name: string; avatar_url: string | null; specialization: string | null;
  is_verified: boolean; available: boolean; rating: number | null; review_count: number; services: NearbyService[];
  primary_service_area: ServiceArea | null; service_areas: ServiceArea[]; is_demo: boolean; description: string | null;
  distance_km: number | null; location_priority: number; completed_jobs: number;
}
export interface DiscoveryOptions { query?: string; category?: string; radius?: number | null; expand?: boolean; includeDemo?: boolean; citywide?: boolean }
export function useNearbyProfessionals(options: DiscoveryOptions = {}) {
  const { preferences, revision, ready } = usePreferredLocation();
  const area = preferences.selected;
  const [attempt, setAttempt] = useState(0);
  const { query = '', category = '', radius = null, expand = false, includeDemo = false, citywide = false } = options;
  const key = JSON.stringify([area?.city.code, area?.barangay?.code, revision, attempt, query, category, radius, expand, includeDemo, citywide]);
  const [result, setResult] = useState<{ key: string; providers: NearbyProfessional[]; error: string | null }>({ key: '', providers: [], error: null });
  const latest = useRef(0);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    const request = ++latest.current;
    if (!area || !ready || !isSupabaseConfigured) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.rpc('discover_service_providers', {
          p_region_code: area.region.code, p_city_code: area.city.code, p_barangay_code: citywide ? null : area.barangay?.code || null,
          p_query: query.slice(0,160), p_category: category || null, p_radius_km: radius,
          p_expand: expand, p_include_demo: includeDemo,
        }).abortSignal(controller.signal);
        if (queryError) throw queryError;
        if (latest.current === request) setResult({ key, providers: (data || []) as NearbyProfessional[], error: null });
      } catch {
        if (latest.current === request) setResult({ key, providers: [], error: 'Nearby professionals could not be loaded. Please retry.' });
      } finally { clearTimeout(timer); }
    })();
    return () => { latest.current += 1; controller.abort(); clearTimeout(timer); };
  }, [area, key, ready, query, category, radius, expand, includeDemo, citywide]);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let debounce: ReturnType<typeof setTimeout>;
    const channel = supabase.channel(`discovery-${Math.random().toString(36).slice(2)}`);
    for (const table of ['provider_details', 'profiles', 'services', 'reviews', 'provider_availability']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(debounce); debounce = setTimeout(retry, 250);
      });
    }
    channel.subscribe();
    return () => { clearTimeout(debounce); void supabase.removeChannel(channel); };
  }, [retry]);
  const current = area && ready && result.key === key;
  return { providers: current ? result.providers : [], loading: !ready || !!(area && isSupabaseConfigured && result.key !== key),
    error: area && !isSupabaseConfigured ? 'Provider discovery requires Supabase configuration.' : current ? result.error : null, retry };
}
