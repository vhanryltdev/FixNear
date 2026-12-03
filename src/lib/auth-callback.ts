import { supabase } from './supabase';

let lastUrl: string | null = null;
let lastTask: Promise<void> | null = null;
/** Share single-use code exchanges between native browser completion and Router. */
export function consumeAuthCallback(url: string): Promise<void> {
  if (url === lastUrl && lastTask) return lastTask;
  lastUrl = url;
  lastTask = (async () => {
    const parsed = new URL(url);
    const params = new URLSearchParams(parsed.search);
    new URLSearchParams(parsed.hash.replace(/^#/, '')).forEach((value, key) => { if (!params.has(key)) params.set(key, value); });
    const errorMessage = params.get('error_description') || params.get('error');
    if (errorMessage) throw new Error(errorMessage);
    const code = params.get('code');
    const tokenHash = params.get('token_hash');
    const type = params.get('type');
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw error;
    } else if (tokenHash && type) {
      if (!['signup', 'recovery', 'email'].includes(type)) throw new Error('Unsupported authentication link.');
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as 'signup' | 'recovery' | 'email' });
      if (error) throw error;
    } else if (params.get('access_token') && params.get('refresh_token')) {
      const { error } = await supabase.auth.setSession({ access_token: params.get('access_token')!, refresh_token: params.get('refresh_token')! });
      if (error) throw error;
    } else {
      throw new Error('This link is incomplete. Request a new confirmation email or sign in again.');
    }
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error('This authentication link is invalid or expired. Request a new email.');
  })();
  return lastTask;
}
