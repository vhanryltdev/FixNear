import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Platform-adaptive storage adapter for Supabase Auth.
 * Uses AsyncStorage on native platforms (iOS, Android, Expo Go).
 * Gracefully falls back on web and during Server-Side Rendering (SSR) without referencing window.
 */

const memoryStore = new Map<string, string>();

export const authStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        try {
          return window.localStorage.getItem(key);
        } catch {
          return memoryStore.get(key) ?? null;
        }
      }
      return memoryStore.get(key) ?? null;
    }
    return AsyncStorage.getItem(key);
  },

  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        try {
          window.localStorage.setItem(key, value);
          return;
        } catch {
          memoryStore.set(key, value);
          return;
        }
      }
      memoryStore.set(key, value);
      return;
    }
    return AsyncStorage.setItem(key, value);
  },

  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        try {
          window.localStorage.removeItem(key);
          return;
        } catch {
          memoryStore.delete(key);
          return;
        }
      }
      memoryStore.delete(key);
      return;
    }
    return AsyncStorage.removeItem(key);
  },
};

