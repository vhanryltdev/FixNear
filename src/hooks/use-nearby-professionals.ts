import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export interface NearbyService { id: string; title: string; price: number; category_id: string; image_url: string | null; availability_status: string }
export interface NearbyProfessional {
  id: string; name: string; avatar_url: string | null; specialization: string | null;
  is_verified: boolean; available: boolean; rating: number | null; review_count: number; services: NearbyService[];
}
export function useNearbyProfessionals() {
  const { preferences, revision, ready } = usePreferredLocation();
  const area = preferences.selected;
  const [attempt, setAttempt] = useState(0);
  const key = `${area?.city.code}:${area?.barangay?.code}:${revision}:${attempt}`;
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
        const { data, error: queryError } = await supabase.rpc('nearby_service_providers', {
          p_region_code: area.region.code, p_city_code: area.city.code, p_barangay_code: area.barangay?.code || null,
        }).abortSignal(controller.signal);
        if (queryError) throw queryError;
        if (latest.current === request) setResult({ key, providers: (data || []) as NearbyProfessional[], error: null });
      } catch {
        if (latest.current === request) setResult({ key, providers: [], error: 'Nearby professionals could not be loaded. Please retry.' });
      } finally { clearTimeout(timer); }
    })();
    return () => { latest.current += 1; controller.abort(); clearTimeout(timer); };
  }, [area, key, ready]);
  const current = area && ready && result.key === key;
  return { providers: current ? result.providers : [], loading: !ready || !!(area && isSupabaseConfigured && result.key !== key),
    error: area && !isSupabaseConfigured ? 'Provider discovery requires Supabase configuration.' : current ? result.error : null, retry };
}
