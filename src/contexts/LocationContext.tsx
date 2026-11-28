import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { confirmArea, emptyPreferences, sanitizePreferences } from '@/lib/service-area';
import type { LocationPreferences, ServiceArea } from '@/lib/service-area';

interface LocationState {
  preferences: LocationPreferences;
  ready: boolean;
  error: string | null;
  revision: number;
  refresh: () => void;
  visible: boolean;
  locateOnOpen: boolean;
  mode: 'preference' | 'coverage';
  open: (locate?: boolean, mode?: 'preference' | 'coverage') => void;
  close: () => void;
  confirm: (area: ServiceArea, save: boolean) => Promise<void>;
  removeSaved: (code: string) => Promise<void>;
}
const Context = createContext<LocationState | null>(null);
export function LocationProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, isConfigured, isLoading } = useAuth();
  const owner = user?.id || 'guest';
  const identity = useRef(owner);
  const [stored, setStored] = useState(() => ({ owner, preferences: emptyPreferences() }));
  const preferences = stored.owner === owner ? stored.preferences : emptyPreferences();
  const setPreferences = (value: LocationPreferences) => setStored({ owner, preferences: value });
  const current = useRef(preferences);
  useEffect(() => { current.current = preferences; }, [preferences]);
  useEffect(() => { identity.current = owner; return () => { identity.current = 'closed'; }; }, [owner]);
  const [readyOwner, setReadyOwner] = useState<string | null>(null);
  const ready = readyOwner === owner;
  const [error, setError] = useState<string | null>(null);
  const [opened, setVisible] = useState(false);
  const [modalOwner, setModalOwner] = useState(owner);
  const visible = opened && modalOwner === owner;
  const [locateOnOpen, setLocateOnOpen] = useState(false);
  const [mode, setMode] = useState<'preference' | 'coverage'>('preference');
  const [revision, setRevision] = useState(0);
  const mutation = useRef(false);

  useEffect(() => {
    if (isLoading) return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(`fixnear:locations:${owner}`).catch(() => null);
        if (!active) return;
        let local = emptyPreferences();
        try { if (raw) local = sanitizePreferences(JSON.parse(raw)); } catch { /* Recover corrupt local data from the account below. */ }
        setStored({ owner, preferences: local });
        if (owner !== 'guest' && isConfigured) {
          const { data, error: loadError } = await supabase.from('user_location_preferences')
            .select('preferences').eq('user_id', owner).abortSignal(controller.signal).maybeSingle();
          if (loadError) throw loadError;
          if (!active) return;
          if (data) {
            const restored = sanitizePreferences(data.preferences);
            setStored({ owner, preferences: restored });
            await AsyncStorage.setItem(`fixnear:locations:${owner}`, JSON.stringify(restored));
          }
        }
      } catch {
        if (active) setError('Could not sync your saved location. You can retry by confirming your area again.');
      } finally { clearTimeout(timer); if (active) setReadyOwner(owner); }
    })();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [owner, isConfigured, isLoading]);

  const persist = async (next: LocationPreferences) => {
    const account = identity.current;
    const clean = sanitizePreferences(next);
    if (user && isConfigured) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const { error: saveError } = await supabase.from('user_location_preferences')
          .upsert({ user_id: account, preferences: clean, updated_at: new Date().toISOString() })
          .abortSignal(controller.signal);
        if (saveError) throw new Error('Your location could not be saved to your account. Check your connection and retry.');
      } finally { clearTimeout(timer); }
    }
    await AsyncStorage.setItem(`fixnear:locations:${account}`, JSON.stringify(clean));
    if (identity.current !== account) throw new Error('Your account changed. Select your location again.');
    setPreferences(clean); setError(null); setRevision(value => value + 1);
  };
  const confirm = async (area: ServiceArea, save: boolean) => {
    if (mutation.current) throw new Error('Please wait for the current save.');
    mutation.current = true;
    try {
      if (mode === 'coverage') {
        if (profile?.account_type !== 'Service Provider') throw new Error('Sign in as a service provider first.');
        const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
        try {
          const { error: coverageError } = await supabase.rpc('add_my_service_area', { p_area: area }).abortSignal(controller.signal);
          if (coverageError) throw new Error(coverageError.message);
        } finally { clearTimeout(timer); }
        setRevision(value => value + 1);
      } else { await persist(confirmArea(current.current, area, save)); }
      setVisible(false);
    } finally { mutation.current = false; }
  };
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  return <Context.Provider value={{ preferences, ready, error, revision, refresh, visible, locateOnOpen, mode,
    open: (locate = false, nextMode = 'preference') => { setModalOwner(owner); setMode(nextMode); setLocateOnOpen(locate); setVisible(true); },
    close: () => setVisible(false), confirm,
    removeSaved: async code => { if (mutation.current) return; mutation.current = true;
      try { await persist({ ...current.current, saved: current.current.saved.filter(a => (a.barangay?.code || a.city.code) !== code) }); }
      finally { mutation.current = false; } },
  }}>{children}</Context.Provider>;
}
export function usePreferredLocation(): LocationState {
  const value = useContext(Context);
  if (!value) throw new Error('LocationProvider is missing.');
  return value;
}
