import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';

interface PresenceContextType {
  onlineUserIds: Set<string>;
  isUserOnline: (userId?: string | null) => boolean;
  isSelfOnline: boolean;
}

const PresenceContext = createContext<PresenceContextType>({
  onlineUserIds: new Set(),
  isUserOnline: () => false,
  isSelfOnline: false,
});

export function PresenceProvider({ children }: { children: ReactNode }) {
  const { user, isConfigured } = useAuth();
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(() => new Set());
  const [isSelfOnline, setIsSelfOnline] = useState(false);
  const [presenceOwner, setPresenceOwner] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured || !isSupabaseConfigured || !user?.id) {
      return;
    }

    const userId = user.id;
    let isMounted = true;

    const updateLastSeen = async () => {
      try {
        await supabase
          .from('profiles')
          .update({ last_seen_at: new Date().toISOString() })
          .eq('id', userId);
      } catch {
        // Ignore transient network errors during heartbeat
      }
    };

    const channel = supabase.channel('fixnear-online-presence', {
      config: {
        presence: {
          key: userId,
        },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        if (!isMounted) return;
        const state = channel.presenceState();
        const nextSet = new Set<string>(Object.keys(state));
        setOnlineUserIds(nextSet);
        setPresenceOwner(userId);
        setIsSelfOnline(nextSet.has(userId));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: userId,
            online_at: new Date().toISOString(),
          });
          await updateLastSeen();
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          if (isMounted) { setIsSelfOnline(false); setOnlineUserIds(new Set()); }
        }
      });

    // Heartbeat every 45s to keep last_seen_at fresh
    const heartbeat = setInterval(updateLastSeen, 45000);

    // Handle foreground/background transitions on mobile
    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        channel
          .track({ user_id: userId, online_at: new Date().toISOString() })
          .catch(() => {});
        updateLastSeen();
      } else if (nextState === 'background' || nextState === 'inactive') {
        channel.untrack().catch(() => {});
        updateLastSeen();
      }
    });

    return () => {
      isMounted = false;
      clearInterval(heartbeat);
      appStateSub.remove();
      channel.untrack().catch(() => {});
      supabase.removeChannel(channel);
      setIsSelfOnline(false);
    };
  }, [user?.id, isConfigured]);

  const isUserOnline = (userId?: string | null): boolean => {
    if (!userId || !user?.id || presenceOwner !== user.id) return false;
    return onlineUserIds.has(userId);
  };

  return (
    <PresenceContext.Provider value={{ onlineUserIds: user?.id && presenceOwner === user.id ? onlineUserIds : new Set(), isUserOnline, isSelfOnline: !!user?.id && presenceOwner === user.id && isSelfOnline }}>
      {children}
    </PresenceContext.Provider>
  );
}

export function usePresence(): PresenceContextType {
  return useContext(PresenceContext);
}
