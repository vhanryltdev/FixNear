import { Platform } from 'react-native';
import * as Linking from 'expo-linking';

export function authRedirectUrl(type?: 'recovery'): string {
  const base = Platform.OS === 'web' && typeof window !== 'undefined'
    ? new URL('/auth/callback', window.location.origin).toString()
    : Linking.createURL('auth/callback');
  return type ? `${base}${base.includes('?') ? '&' : '?'}type=${type}` : base;
}
