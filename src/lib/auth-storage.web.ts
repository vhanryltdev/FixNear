/**
 * Web-compatible storage adapter for Supabase Auth.
 * Handles both browser execution (localStorage) and Server-Side Rendering (SSR/Node.js).
 * Never directly accesses window or localStorage without checking their existence.
 */

const memoryStore = new Map<string, string>();

function hasBrowserStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return typeof window.localStorage !== 'undefined' && window.localStorage !== null;
  } catch {
    return false;
  }
}

export const authStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (!hasBrowserStorage()) {
      return memoryStore.get(key) ?? null;
    }
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  },

  setItem: async (key: string, value: string): Promise<void> => {
    if (!hasBrowserStorage()) {
      memoryStore.set(key, value);
      return;
    }
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memoryStore.set(key, value);
    }
  },

  removeItem: async (key: string): Promise<void> => {
    if (!hasBrowserStorage()) {
      memoryStore.delete(key);
      return;
    }
    try {
      window.localStorage.removeItem(key);
    } catch {
      memoryStore.delete(key);
    }
  },
};

