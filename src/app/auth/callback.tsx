import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle, AlertCircle } from 'lucide-react-native';
import * as Linking from 'expo-linking';

import { FixNearColors } from '@/constants/theme';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { recoveryPasswordError } from '@/lib/auth-validation';
import { consumeAuthCallback } from '@/lib/auth-callback';
import { authRedirectUrl } from '@/lib/auth-redirect';

export default function AuthCallbackScreen() {
  const insets = useSafeAreaInsets();
  const { refreshProfile } = useAuth();
  const incomingUrl = Linking.useLinkingURL();
  const params = useLocalSearchParams<{
    code?: string;
    token_hash?: string;
    type?: string;
    error_description?: string;
    access_token?: string;
    refresh_token?: string;
  }>();
  const callbackUrl = incomingUrl || (() => {
    const url = new URL(authRedirectUrl());
    Object.entries(params).forEach(([key, value]) => { if (typeof value === 'string') url.searchParams.set(key, value); });
    return url.toString();
  })();
  const isRecovery = params.type === 'recovery' || new URLSearchParams(new URL(callbackUrl).hash.replace(/^#/, '')).get('type') === 'recovery';

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your authentication link...');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [destination, setDestination] = useState<'/' | '/profile'>('/profile');
  const callbackTask = useRef<{ url: string; task: Promise<void> } | null>(null);

  useEffect(() => {
    let cancelled = false;

    const handleCallback = async () => {
      if (params.error_description) {
        if (!cancelled) {
          setStatus('error');
          setMessage(params.error_description);
        }
        return;
      }

      if (!isSupabaseConfigured) {
        if (!cancelled) {
          setStatus('error');
          setMessage('Authentication is unavailable until Supabase is configured.');
        }
        return;
      }

      try {
        // Reuse the exchange promise when effects rerun: auth codes are single-use.
        if (callbackTask.current?.url !== callbackUrl) callbackTask.current = { url: callbackUrl, task: consumeAuthCallback(callbackUrl) };
        await callbackTask.current.task;

        await refreshProfile();
        const { data: auth } = await supabase.auth.getUser();
        const { data: savedProfile, error: profileError } = await supabase.from('profiles').select('account_type').eq('id', auth.user?.id || '').maybeSingle();
        if (profileError) throw profileError;
        const target = savedProfile?.account_type === 'Customer' ? '/' : '/profile';
        if (!cancelled) {
          setDestination(target);
          setStatus('success');
          setMessage(
            isRecovery
              ? 'Choose a new password to finish resetting your account.'
              : 'Your email address has been verified! Welcome to FixNear.'
          );
          if (!isRecovery) router.replace(target);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setStatus('error');
          setMessage(
            err instanceof Error
              ? err.message
              : 'This verification link is invalid or has expired.'
          );
        }
      }
    };

    handleCallback();
    return () => {
      cancelled = true;
    };
  }, [callbackUrl, isRecovery, params.error_description, refreshProfile]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.card}>
        {status === 'verifying' && (
          <>
            <ActivityIndicator size="large" color={FixNearColors.primary} />
            <Text style={styles.title}>Verifying Account</Text>
            <Text style={styles.subtitle}>{message}</Text>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle size={52} color={FixNearColors.successGreen} strokeWidth={2.2} />
            <Text style={styles.title}>Verification Successful</Text>
            <Text style={styles.subtitle}>{message}</Text>
            {isRecovery && !passwordUpdated ? (
              <>
                <TextInput style={styles.input} accessibilityLabel="New password"
                  placeholder="New password (at least 8 characters)" secureTextEntry
                  autoCapitalize="none" value={password} onChangeText={setPassword} editable={!saving} />
                <TextInput style={styles.input} accessibilityLabel="Confirm new password"
                  placeholder="Confirm new password" secureTextEntry autoCapitalize="none"
                  value={confirmPassword} onChangeText={setConfirmPassword} editable={!saving} />
                {passwordError ? <Text style={styles.subtitle}>{passwordError}</Text> : null}
                <Pressable style={styles.primaryBtn} disabled={saving} onPress={async () => {
                  if (saving) return;
                  const validationError = recoveryPasswordError(password, confirmPassword);
                  if (validationError) {
                    setPasswordError(validationError);
                    return;
                  }
                  setSaving(true);
                  setPasswordError('');
                  try {
                    const { error } = await supabase.auth.updateUser({ password });
                    if (error) throw error;
                    setPasswordUpdated(true);
                    setPassword('');
                    setConfirmPassword('');
                    setMessage('Your password has been updated.');
                  } catch (error: unknown) {
                    setPasswordError(error instanceof Error ? error.message : 'Could not update your password.');
                  } finally {
                    setSaving(false);
                  }
                }}>
                  {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>Save new password</Text>}
                </Pressable>
              </>
            ) : null}
            <Pressable
              onPress={() => router.replace(destination)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Continue to FixNear</Text>
            </Pressable>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle size={52} color="#DC2626" strokeWidth={2.2} />
            <Text style={styles.title}>Verification Failed</Text>
            <Text style={styles.subtitle}>{message}</Text>
            <Pressable
              onPress={() => router.replace('/profile')}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Return to Sign In</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    width: '100%', minHeight: 48, padding: 12, borderRadius: 12,
    borderWidth: 1, borderColor: FixNearColors.border, color: FixNearColors.darkNavy,
  },
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: FixNearColors.white,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryBtn: {
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 8,
    width: '100%',
    alignItems: 'center',
  },
  primaryBtnText: {
    color: FixNearColors.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
