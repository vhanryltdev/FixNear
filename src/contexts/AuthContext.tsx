import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Profile, ProviderDetail, AccountType } from '@/types/database';
import { registrationMetadata } from '@/lib/auth-validation';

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
  isConfigured: boolean;
  profileError: string | null;
  completeProfile: (params: Pick<SignUpParams, 'firstName' | 'lastName' | 'phone' | 'accountType'>) => Promise<{ error: string | null }>;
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
    return 'Password is too weak. Please use at least 6 characters.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Network connection issue. Please check your internet connection.';
  }
  return msg;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [providerDetail, setProviderDetail] = useState<ProviderDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const activeUserId = useRef<string | null>(null);
  const profileRequest = useRef(0);

  const fetchProfileAndDetails = useCallback(async (userId: string) => {
    const request = ++profileRequest.current;
    const isCurrent = () => activeUserId.current === userId && profileRequest.current === request;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      if (!isSupabaseConfigured) return;

      // 1. Fetch user profile
      const { data: profileData, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .abortSignal(controller.signal)
        .maybeSingle();

      if (!isCurrent()) return;
      if (profileErr) throw profileErr;
      setProfileError(null);
      setProviderDetail(null);
      if (profileData) {
        setProfile(profileData as Profile);

        // 2. If provider, fetch provider details
        if (profileData.account_type === 'Service Provider') {
          const { data: provData } = await supabase
            .from('provider_details')
            .select('*')
            .eq('user_id', userId)
            .abortSignal(controller.signal)
            .single();

          if (provData && isCurrent()) {
            setProviderDetail(provData as ProviderDetail);
          }
        }
      } else {
        setProfile(null);
      }
    } catch (err) {
      if (isCurrent()) setProfileError(formatAuthError(err));
      console.warn('[FixNear Auth] Error fetching profile:', err);
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    // A stalled session refresh must not leave the whole marketplace behind a spinner.
    const startupTimeout = setTimeout(() => {
      if (isMounted) setIsLoading(false);
    }, 15000);

    const initializeAuth = async () => {
      try {
        if (!isSupabaseConfigured) {
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('[FixNear Auth] getSession error:', error.message);
        } else if (data.session && isMounted) {
          setSession(data.session);
          setUser(data.session.user);
          activeUserId.current = data.session.user.id;
          await fetchProfileAndDetails(data.session.user.id);
        }
      } catch (err) {
        console.warn('[FixNear Auth] initialization error:', err);
      } finally {
        clearTimeout(startupTimeout);
        if (isMounted) setIsLoading(false);
      }
    };

    initializeAuth();

    // Listen to real-time auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!isMounted) return;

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
      clearTimeout(startupTimeout);
      activeUserId.current = null;
      authListener?.subscription?.unsubscribe();
    };
  }, [fetchProfileAndDetails]);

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
    try {
      const metadata = registrationMetadata(params);
      // 1. Create auth user in Supabase with deep-link redirect
      const redirectTo = Linking.createURL('auth/callback');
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

      // The database trigger owns profile creation, including confirmation-required signups.
      if (authData.user) {
        const needsConfirmation = !authData.session;
        if (authData.session) {
          await fetchProfileAndDetails(authData.user.id);
        }

        return { error: null, needsConfirmation };
      }

      return { error: 'Failed to create user account.' };
    } catch (err: unknown) {
      return { error: formatAuthError(err) };
    }
  };

  const resendVerificationEmail = async (email: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      return { error: 'Email verification is unavailable until Supabase is configured.' };
    }
    try {
      const redirectTo = Linking.createURL('auth/callback');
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
      const redirectTo = Linking.createURL('auth/callback', { queryParams: { type: 'recovery' } });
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
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('[FixNear Auth] signOut error:', err);
    } finally {
      activeUserId.current = null;
      profileRequest.current += 1;
      setSession(null);
      setUser(null);
      setProfile(null);
      setProviderDetail(null);
    }
  };

  const completeProfile: AuthContextType['completeProfile'] = async (params) => {
    if (!user || !isSupabaseConfigured) return { error: 'Please sign in first.' };
    try {
      const metadata = registrationMetadata(params);
      const { error } = await supabase.rpc('complete_my_profile', {
        p_first_name: metadata.first_name,
        p_last_name: metadata.last_name,
        p_phone: metadata.phone,
        p_account_type: metadata.account_type,
      });
      if (error) return { error: error.message };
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
        isConfigured: isSupabaseConfigured,
        profileError,
        completeProfile,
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

