import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle, AlertCircle } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';

export default function AuthCallbackScreen() {
  const insets = useSafeAreaInsets();
  const { refreshProfile } = useAuth();
  const params = useLocalSearchParams<{
    code?: string;
    token_hash?: string;
    type?: string;
    error_description?: string;
  }>();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your authentication link...');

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
          setStatus('success');
          setMessage('Demo mode verification complete.');
        }
        return;
      }

      try {
        if (params.code) {
          const { error } = await supabase.auth.exchangeCodeForSession(params.code);
          if (error) throw error;
        } else if (params.token_hash && params.type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: params.token_hash,
            type: params.type as 'signup' | 'recovery' | 'email',
          });
          if (error) throw error;
        }

        await refreshProfile();
        if (!cancelled) {
          setStatus('success');
          setMessage(
            params.type === 'recovery'
              ? 'Password reset verified. You can now set a new password in Settings.'
              : 'Your email address has been verified! Welcome to FixNear.'
          );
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
  }, [params.code, params.token_hash, params.type, params.error_description, refreshProfile]);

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
            <Pressable
              onPress={() => router.replace('/profile')}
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
