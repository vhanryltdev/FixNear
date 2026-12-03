import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { authStorage } from './auth-storage';

const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const rawKey = [process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY].find(isValidSupabaseKey) || '';

/**
 * Validates that a Supabase URL is non-empty, well-formed, and not a template placeholder.
 */
function isValidSupabaseUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (
    trimmed.includes('your-project-ref') ||
    trimmed.includes('placeholder') ||
    trimmed.includes('xyzcompany') ||
    trimmed.includes('example.com')
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates that a Supabase Key is non-empty, sufficient length, and not a template placeholder.
 */
function isValidSupabaseKey(key?: string): boolean {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (
    trimmed.includes('your-actual-publishable') ||
    trimmed.includes('placeholder') ||
    trimmed.includes('your-anon-key') ||
    trimmed.length < 20
  ) {
    return false;
  }
  return true;
}

export const isSupabaseConfigured = isValidSupabaseUrl(rawUrl) && isValidSupabaseKey(rawKey);

if (!isSupabaseConfigured) {
  console.info(
    '[FixNear Supabase] Supabase is running in demo/offline mode. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env file to enable live database and authentication.'
  );
}

// Fallback values for client initialization if credentials are not yet configured
const clientUrl = isSupabaseConfigured
  ? rawUrl.trim()
  : 'https://placeholder.supabase.co';

const clientKey = isSupabaseConfigured
  ? rawKey.trim()
  : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24ifQ.demo';

/**
 * Singleton Supabase client configured with SSR-safe, platform-adaptive storage:
 * - Native (iOS/Android/Expo Go): AsyncStorage
 * - Web Browser: window.localStorage
 * - Web SSR (Node.js): In-memory safe store (never accesses window directly)
 */
export const supabase = createClient(clientUrl, clientKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    flowType: 'pkce',
    // The callback screen owns code exchange on every platform.
    detectSessionInUrl: false,
  },
});
