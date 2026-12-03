import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Profile, ProviderDetail, AccountType } from '@/types/database';
import { registrationMetadata, registrationCredentialsError, isDuplicateSignup, phoneNumberError } from '@/lib/auth-validation';
import { authRedirectUrl } from '@/lib/auth-redirect';
import { consumeAuthCallback } from '@/lib/auth-callback';
import { providerOnboardingPayload } from '@/lib/provider-onboarding';
import type { ProviderOnboarding } from '@/lib/provider-onboarding';

export interface SignUpParams {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  accountType: Exclude<AccountType, 'Administrator'>;
  businessName?: string;
  serviceCategory?: string;
  serviceArea?: string;
  description?: string;
  providerSetup?: ProviderOnboarding;
}

export interface UpdateProfileParams {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  avatar_url?: string | null;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  providerDetail: ProviderDetail | null;
  isLoading: boolean;
  startupError: string | null;
  isConfigured: boolean;
  profileError: string | null;
  retryInitialization: () => void;
  completeProfile: (params: Pick<SignUpParams, 'firstName' | 'lastName' | 'phone' | 'accountType' | 'providerSetup'>) => Promise<{ error: string | null }>;
  completeProviderSetup: (params: ProviderOnboarding) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (params: SignUpParams) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  resendVerificationEmail: (email: string) => Promise<{ error: string | null }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updateProfile: (updates: UpdateProfileParams) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to translate common Supabase error messages into clean, user-friendly language
function formatAuthError(error: unknown): string {
  if (!error) return 'An unexpected error occurred.';
  const msg = error instanceof Error ? error.message
    : typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message : String(error);
  const normalizedMessage = msg.toLowerCase();

  if (msg.includes('Invalid login credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (msg.includes('Email not confirmed')) {
    return 'Please confirm your email address before logging in.';
  }
  if (msg.includes('User already registered') || msg.includes('already exists')) {
    return 'An account with this email address already exists. Please log in instead.';
  }
  if (msg.includes('Password should be at least')) {
    return msg;
  }
  if (normalizedMessage.includes('network') || normalizedMessage.includes('fetch')
    || normalizedMessage.includes('timeout') || normalizedMessage.includes('abort')) {
    return 'Network connection issue. Please check your internet connection.';
  }
  if (msg.includes('Database error saving new user')) {
    return 'Registration could not save your profile because a database trigger failed. Please contact support with this error: Database error saving new user.';
  }
  return msg;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [providerDetail, setProviderDetail] = useState<ProviderDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const activeUserId = useRef<string | null>(null);
  const profileRequest = useRef(0);
  const initializeAuthRef = useRef<(() => Promise<void>) | null>(null);
  const signupPending = useRef(false);
  const googlePending = useRef(false);

  const fetchProfileAndDetails = useCallback(async (userId: string, options?: { propagateError?: boolean }) => {
    const request = ++profileRequest.current;
    const isCurrent = () => activeUserId.current === userId && profileRequest.current === request;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      if (!isSupabaseConfigured) return;

      // 1. Fetch user profile
      const profileResult = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .abortSignal(controller.signal)
        .maybeSingle();
      let profileData = profileResult.data;

      if (!isCurrent()) return;
      if (profileResult.error) throw profileResult.error;
      if (!profileData) {
        // Recover only the signed-in account, using the existing validated RPC.
        const { data: auth, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        const metadata = auth.user?.user_metadata;
        if (auth.user?.id === userId && auth.user.email_confirmed_at && metadata?.first_name && metadata?.last_name
          && ['Customer', 'Service Provider'].includes(metadata.account_type)) {
          const { error: recoveryError } = await supabase.rpc('complete_my_profile', {
            p_first_name: metadata.first_name, p_last_name: metadata.last_name,
            p_phone: metadata.phone || null, p_account_type: metadata.account_type,
          }).abortSignal(controller.signal);
          if (recoveryError) throw recoveryError;
          const recovered = await supabase.from('profiles').select('*').eq('id', userId).abortSignal(controller.signal).maybeSingle();
          if (recovered.error) throw recovered.error;
          profileData = recovered.data;
        }
      }
      if (!isCurrent()) return;
      setProfileError(null);
      setProviderDetail(null);
      if (profileData) {
        setProfile(profileData as Profile);

        // 2. If provider, fetch provider details
        if (profileData.account_type === 'Service Provider') {
          const providerResult = await supabase
            .from('provider_details')
            .select('*')
            .eq('user_id', userId)
            .abortSignal(controller.signal)
            .maybeSingle();
          let provData = providerResult.data;
          if (providerResult.error) throw providerResult.error;
          if (!provData) {
            const { data: auth, error: authError } = await supabase.auth.getUser();
            if (authError) throw authError;
            if (!isCurrent() || auth.user?.id !== userId) return;
            const metadata = auth.user?.user_metadata;
            const { error: createError } = await supabase.from('provider_details').upsert({
              user_id: userId, approval_status: 'pending',
              business_name: typeof metadata?.business_name === 'string' ? metadata.business_name.trim() || null : null,
              service_area: typeof metadata?.service_area === 'string' ? metadata.service_area.trim() || null : null,
              description: typeof metadata?.description === 'string' ? metadata.description.trim() || null : null,
            }, { onConflict: 'user_id', ignoreDuplicates: true }).abortSignal(controller.signal);
            if (createError) throw createError;
            const recovered = await supabase.from('provider_details').select('*').eq('user_id', userId).abortSignal(controller.signal).maybeSingle();
            if (recovered.error) throw recovered.error;
            provData = recovered.data;
          }

          if (provData && isCurrent()) {
            if (!provData.onboarding_completed_at) {
              const { data: auth } = await supabase.auth.getUser();
              const pendingSetup = auth.user?.user_metadata?.provider_onboarding;
              if (isCurrent() && auth.user?.id === userId && pendingSetup?.version === 1) {
                const { error: setupError } = await supabase.rpc('complete_provider_onboarding', { p_data: pendingSetup }).abortSignal(controller.signal);
                if (setupError) throw setupError;
                const recovered = await supabase.from('provider_details').select('*').eq('user_id', userId).abortSignal(controller.signal).maybeSingle();
                if (recovered.error) throw recovered.error;
                provData = recovered.data;
              }
            }
            if (!isCurrent()) return;
            setProviderDetail(provData as ProviderDetail);
          }
        }
      } else {
        setProfile(null);
      }
    } catch (err) {
      if (isCurrent()) setProfileError(formatAuthError(err));
      console.warn('[FixNear Auth] Error fetching profile:', err);
      if (options?.propagateError) throw err;
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    let initializationRun = 0;
    let isInitializing = false;

    const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number): Promise<T> => new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => reject(new Error('Startup initialization timed out.')), timeoutMs);
      promise.then(
        value => { clearTimeout(timeoutId); resolve(value); },
        error => { clearTimeout(timeoutId); reject(error); },
      );
    });

    const initializeAuth = async () => {
      const currentRun = ++initializationRun;
      isInitializing = true;
      setIsLoading(true);
      setStartupError(null);
      try {
        if (!isSupabaseConfigured) {
          return;
        }

        const { data, error } = await withTimeout(supabase.auth.getSession(), 10000);
        if (error) throw error;
        if (!isMounted || currentRun !== initializationRun) return;

        if (data.session) {
          setSession(data.session);
          setUser(data.session.user);
          activeUserId.current = data.session.user.id;
          await withTimeout(
            fetchProfileAndDetails(data.session.user.id, { propagateError: true }),
            10000,
          );
        } else {
          activeUserId.current = null;
          setSession(null);
          setUser(null);
          setProfile(null);
          setProviderDetail(null);
        }
      } catch (err) {
        if (isMounted && currentRun === initializationRun) {
          setStartupError(formatAuthError(err));
          console.warn('[FixNear Auth] initialization error:', err);
        }
      } finally {
        if (isMounted && currentRun === initializationRun) {
          isInitializing = false;
          setIsLoading(false);
        }
      }
    };

    initializeAuthRef.current = initializeAuth;
    void initializeAuth();

    // Listen to real-time auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!isMounted || isInitializing) return;

        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (activeUserId.current !== (newSession?.user.id ?? null)) {
          setProfile(null);
          setProviderDetail(null);
          setProfileError(null);
        }
        activeUserId.current = newSession?.user.id ?? null;

        if (newSession?.user) {
          // Supabase holds an auth lock during this callback. Run queries after it returns.
          setTimeout(() => {
            if (isMounted && activeUserId.current === newSession.user.id) {
              void fetchProfileAndDetails(newSession.user.id);
            }
          }, 0);
        } else {
          setProfile(null);
          setProviderDetail(null);
        }
        setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
      initializationRun += 1;
      initializeAuthRef.current = null;
      activeUserId.current = null;
      authListener?.subscription?.unsubscribe();
    };
  }, [fetchProfileAndDetails]);

  const retryInitialization = useCallback(() => {
    void initializeAuthRef.current?.();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (activeUserId.current) {
      await fetchProfileAndDetails(activeUserId.current);
    }
  }, [fetchProfileAndDetails]);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      return { error: 'Sign-in is unavailable until Supabase is configured.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { error: formatAuthError(error) };
      }

      if (data.user) {
        activeUserId.current = data.user.id;
        setUser(data.user);
        setSession(data.session);
        await fetchProfileAndDetails(data.user.id);
      }

      return { error: null };
    } catch (err: unknown) {
      return { error: formatAuthError(err) };
    }
  };

  const signUp = async (
    params: SignUpParams
  ): Promise<{ error: string | null; needsConfirmation?: boolean }> => {
    if (!isSupabaseConfigured) {
      return { error: 'Registration is unavailable until Supabase is configured.' };
    }
    if (signupPending.current) return { error: 'Registration is already in progress. Please wait.' };
    const credentialsError = registrationCredentialsError(params.email, params.password);
    if (credentialsError) return { error: credentialsError };
    if (params.phone?.trim()) {
      const phoneError = phoneNumberError(params.phone);
      if (phoneError) return { error: phoneError };
    }
    signupPending.current = true;
    try {
      const metadata = registrationMetadata(params);
      // 1. Create auth user in Supabase with deep-link redirect
      const redirectTo = authRedirectUrl();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: params.email.trim(),
        password: params.password,
        options: {
          emailRedirectTo: redirectTo,
          data: metadata,
        },
      });

      if (authError) {
        return { error: formatAuthError(authError) };
      }
      if (isDuplicateSignup(authData.user)) {
        return { error: 'An account with this email already exists. Sign in or reset your password.' };
      }

      // The database trigger owns profile creation, including confirmation-required signups.
      if (authData.user) {
        const needsConfirmation = !authData.session;
        if (authData.session) {
          activeUserId.current = authData.user.id;
          setSession(authData.session);
          setUser(authData.user);
          await fetchProfileAndDetails(authData.user.id);
        }

        return { error: null, needsConfirmation };
      }

      return { error: 'Failed to create user account.' };
    } catch (err: unknown) {
      return { error: formatAuthError(err) };
    } finally {
      signupPending.current = false;
    }
  };

  const resendVerificationEmail = async (email: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      return { error: 'Email verification is unavailable until Supabase is configured.' };
    }
    try {
      const redirectTo = authRedirectUrl();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: redirectTo },
      });
      if (error) {
        return { error: formatAuthError(error) };
      }
      return { error: null };
    } catch (err: unknown) {
      return { error: formatAuthError(err) };
    }
  };

  const resetPassword = async (email: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      return { error: 'Password reset is unavailable until Supabase is configured.' };
    }
    try {
      const redirectTo = authRedirectUrl('recovery');
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) {
        return { error: formatAuthError(error) };
      }
      return { error: null };
    } catch (err: unknown) {
      return { error: formatAuthError(err) };
    }
  };

  const signInWithGoogle: AuthContextType['signInWithGoogle'] = async () => {
    if (!isSupabaseConfigured) return { error: 'Google sign-in is unavailable until Supabase is configured.' };
    if (googlePending.current) return { error: 'Google sign-in is already in progress.' };
    googlePending.current = true;
    try {
      const redirectTo = authRedirectUrl();
      const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: {
        redirectTo, skipBrowserRedirect: Platform.OS !== 'web',
      } });
      if (error) throw error;
      if (Platform.OS !== 'web') {
        if (!data.url) throw new Error('Google sign-in did not return an authorization URL.');
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (result.type !== 'success') return { error: 'Google sign-in was cancelled. You can try again.' };
        await consumeAuthCallback(result.url);
        const { data: auth, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (auth.user) { activeUserId.current = auth.user.id; await fetchProfileAndDetails(auth.user.id); }
      }
      return { error: null };
    } catch (error) { return { error: formatAuthError(error) }; }
    finally { googlePending.current = false; }
  };

  const completeProviderSetup: AuthContextType['completeProviderSetup'] = async (params) => {
    if (!user || !isSupabaseConfigured) return { error: 'Please sign in first.' };
    try {
      const { error } = await supabase.rpc('complete_provider_onboarding', { p_data: providerOnboardingPayload(params) });
      if (error) throw error;
      const saved = await supabase.from('provider_details').select('onboarding_completed_at').eq('user_id', user.id).maybeSingle();
      if (saved.error) throw saved.error;
      if (!saved.data?.onboarding_completed_at) throw new Error('Business setup was not saved. Please retry.');
      await refreshProfile();
      return { error: null };
    } catch (error) { return { error: formatAuthError(error) }; }
  };

  const updateProfile = async (updates: UpdateProfileParams): Promise<{ error: string | null }> => {
    if (!profile) {
      return { error: 'Not authenticated' };
    }
    if (!isSupabaseConfigured) {
      return { error: 'Profile updates are unavailable until Supabase is configured.' };
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);

      if (error) {
        return { error: error.message };
      }

      setProfile({
        ...profile,
        ...updates,
        updated_at: new Date().toISOString(),
      });
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : 'Failed to update profile' };
    }
  };

  const signOut = async () => {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signOut();
        if (error) throw new Error(formatAuthError(error));
      }
      activeUserId.current = null;
      profileRequest.current += 1;
      setSession(null);
      setUser(null);
      setProfile(null);
      setProviderDetail(null);
  };

  const completeProfile: AuthContextType['completeProfile'] = async (params) => {
    if (!user || !isSupabaseConfigured) return { error: 'Please sign in first.' };
    try {
      if (params.accountType === 'Service Provider' && !params.phone?.trim()) return { error: 'Enter a phone number for your professional account.' };
      if (params.phone?.trim()) {
        const phoneError = phoneNumberError(params.phone);
        if (phoneError) return { error: phoneError };
      }
      const metadata = registrationMetadata(params);
      const { error } = await supabase.rpc('complete_my_profile', {
        p_first_name: metadata.first_name,
        p_last_name: metadata.last_name,
        p_phone: metadata.phone,
        p_account_type: metadata.account_type,
      });
      if (error) return { error: error.message };
      const saved = await supabase.from('profiles').select('id').eq('id', user.id).maybeSingle();
      if (saved.error) throw saved.error;
      if (!saved.data) return { error: 'Your profile was not created. Please retry profile completion.' };
      if (params.accountType === 'Service Provider' && params.providerSetup) {
        const setup = await completeProviderSetup(params.providerSetup);
        if (setup.error) return setup;
      }
      await refreshProfile();
      return { error: null };
    } catch (err: unknown) {
      return { error: formatAuthError(err) };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        providerDetail,
        isLoading,
        startupError,
        isConfigured: isSupabaseConfigured,
        profileError,
        retryInitialization,
        completeProfile,
        completeProviderSetup,
        signInWithGoogle,
        signIn,
        signUp,
        resendVerificationEmail,
        resetPassword,
        updateProfile,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}

