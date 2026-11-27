import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Profile, ProviderDetail, AccountType } from '@/types/database';

export interface SignUpParams {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  accountType: AccountType;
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
function formatAuthError(error: any): string {
  if (!error) return 'An unexpected error occurred.';
  const msg = error.message || error.error_description || String(error);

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

  const fetchProfileAndDetails = async (userId: string) => {
    try {
      if (!isSupabaseConfigured) return;

      // 1. Fetch user profile
      const { data: profileData, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileData && !profileErr) {
        setProfile(profileData as Profile);

        // 2. If provider, fetch provider details
        if (profileData.account_type === 'Service Provider') {
          const { data: provData } = await supabase
            .from('provider_details')
            .select('*')
            .eq('user_id', userId)
            .single();

          if (provData) {
            setProviderDetail(provData as ProviderDetail);
          }
        }
      }
    } catch (err) {
      console.warn('[FixNear Auth] Error fetching profile:', err);
    }
  };

  useEffect(() => {
    let isMounted = true;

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
          await fetchProfileAndDetails(data.session.user.id);
        }
      } catch (err) {
        console.warn('[FixNear Auth] initialization error:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    initializeAuth();

    // Listen to real-time auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        if (!isMounted) return;

        setSession(newSession);
        setUser(newSession?.user ?? null);

        if (newSession?.user) {
          await fetchProfileAndDetails(newSession.user.id);
        } else {
          setProfile(null);
          setProviderDetail(null);
        }
        setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfileAndDetails(user.id);
    }
  };

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      // Demo fallback
      const mockProfile: Profile = {
        id: 'demo-user-id',
        first_name: email.split('@')[0],
        last_name: 'Demo',
        email,
        phone: '123-456-7890',
        account_type: 'Customer',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setProfile(mockProfile);
      return { error: null };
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
    } catch (err: any) {
      return { error: formatAuthError(err) };
    }
  };

  const signUp = async (
    params: SignUpParams
  ): Promise<{ error: string | null; needsConfirmation?: boolean }> => {
    if (!isSupabaseConfigured) {
      // Demo fallback
      const mockProfile: Profile = {
        id: 'demo-user-id',
        first_name: params.firstName,
        last_name: params.lastName,
        email: params.email,
        phone: params.phone,
        account_type: params.accountType,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setProfile(mockProfile);
      return { error: null, needsConfirmation: false };
    }

    try {
      // 1. Create auth user in Supabase with deep-link redirect
      const redirectTo = Linking.createURL('auth/callback');
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: params.email.trim(),
        password: params.password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            first_name: params.firstName.trim(),
            last_name: params.lastName.trim(),
            phone: params.phone?.trim() || null,
            account_type: params.accountType,
          },
        },
      });

      if (authError) {
        return { error: formatAuthError(authError) };
      }

      if (authData.user) {
        // 2. Insert record into public.profiles
        const { error: profileError } = await supabase.from('profiles').insert([
          {
            id: authData.user.id,
            first_name: params.firstName.trim(),
            last_name: params.lastName.trim(),
            email: params.email.trim(),
            phone: params.phone?.trim() || null,
            account_type: params.accountType,
          },
        ]);

        if (profileError) {
          console.warn('[FixNear Auth] profiles table insert warning:', profileError.message);
        }

        // 3. If service provider, insert initial provider_details record
        if (params.accountType === 'Service Provider') {
          const { error: provError } = await supabase.from('provider_details').insert([
            {
              user_id: authData.user.id,
              business_name: params.businessName || `${params.firstName}'s Services`,
              service_area: params.serviceArea || 'Local Area',
              description: params.description || null,
              approval_status: 'pending',
            },
          ]);

          if (provError) {
            console.warn('[FixNear Auth] provider_details insert warning:', provError.message);
          }
        }

        const needsConfirmation = !authData.session;
        if (authData.session) {
          await fetchProfileAndDetails(authData.user.id);
        }

        return { error: null, needsConfirmation };
      }

      return { error: 'Failed to create user account.' };
    } catch (err: any) {
      return { error: formatAuthError(err) };
    }
  };

  const resendVerificationEmail = async (email: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      return { error: null };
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
      return { error: null };
    }
    try {
      const redirectTo = Linking.createURL('auth/callback');
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) {
        return { error: formatAuthError(error) };
      }
      return { error: null };
    } catch (err: any) {
      return { error: formatAuthError(err) };
    }
  };

  const updateProfile = async (updates: UpdateProfileParams): Promise<{ error: string | null }> => {
    if (!profile) {
      return { error: 'Not authenticated' };
    }
    if (!isSupabaseConfigured) {
      setProfile({
        ...profile,
        ...updates,
        updated_at: new Date().toISOString(),
      });
      return { error: null };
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
      setSession(null);
      setUser(null);
      setProfile(null);
      setProviderDetail(null);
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

