import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Bell,
  Calendar,
  MessageCircle,
  Star,
  CheckCheck,
  Sparkles,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { NotificationRecord } from '@/types/database';

const DEMO_NOTIFICATIONS: NotificationRecord[] = [
  {
    id: 'notif-1',
    user_id: 'demo',
    title: 'Booking Accepted',
    body: 'Marcus Vance confirmed your Aircon Repair booking for tomorrow at 10:00 AM.',
    type: 'booking',
    is_read: false,
    created_at: new Date(Date.now() - 25 * 60000).toISOString(),
  },
  {
    id: 'notif-2',
    user_id: 'demo',
    title: 'New Message from David Chen',
    body: 'Hello! I have the replacement brake pads ready for your appointment.',
    type: 'message',
    is_read: false,
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: 'notif-3',
    user_id: 'demo',
    title: 'Leave a Review',
    body: 'How was your recent Plumbing service with Carlos Mendez? Tap to rate.',
    type: 'review',
    is_read: true,
    created_at: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
];

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { user, isConfigured } = useAuth();

  const [notifications, setNotifications] = useState<NotificationRecord[]>(DEMO_NOTIFICATIONS);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = async () => {
    if (!isConfigured || !user?.id) return;
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, user_id, title, body, type, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(40);

      if (!error && data && data.length > 0) {
        setNotifications(data as NotificationRecord[]);
      }
    } catch (err) {
      console.warn('[FixNear Notifications] Load error:', err);
    }
  };

  useEffect(() => {
    if (!isConfigured || !user?.id) return;
    let cancelled = false;
    const run = async () => {
      try {
        const { data, error } = await supabase
          .from('notifications')
          .select('id, user_id, title, body, type, is_read, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(40);

        if (!cancelled && !error && data && data.length > 0) {
          setNotifications(data as NotificationRecord[]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    run();

    // Realtime subscription for incoming notifications
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotif = payload.new as NotificationRecord;
          setNotifications((prev) =>
            prev.some((n) => n.id === newNotif.id) ? prev : [newNotif, ...prev]
          );
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [isConfigured, user?.id]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleNotificationPress = async (item: NotificationRecord) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
    );

    if (isConfigured && user?.id && !item.id.startsWith('notif-')) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', item.id);
    }

    if (item.type === 'message') {
      router.push('/messages');
    } else if (item.type === 'booking' || item.type === 'review') {
      router.push('/bookings');
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (isConfigured && user?.id) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const getIconForType = (type: string) => {
    switch (type) {
      case 'message':
        return { Icon: MessageCircle, color: '#2563EB', bg: '#EFF6FF' };
      case 'review':
        return { Icon: Star, color: '#D97706', bg: '#FFFBEB' };
      case 'booking':
        return { Icon: Calendar, color: '#059669', bg: '#ECFDF5' };
      default:
        return { Icon: Sparkles, color: '#7C3AED', bg: '#F5F3FF' };
    }
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} color={FixNearColors.darkNavy} strokeWidth={2.4} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSub}>
              {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
            </Text>
          </View>
          {unreadCount > 0 && (
            <Pressable onPress={handleMarkAllRead} style={styles.markAllBtn}>
              <CheckCheck size={15} color={FixNearColors.primary} />
              <Text style={styles.markAllText}>Mark all</Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={FixNearColors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.centerWrapper}>
          {isLoading ? (
            <ActivityIndicator size="large" color={FixNearColors.primary} style={{ marginTop: 40 }} />
          ) : notifications.length === 0 ? (
            <View style={styles.emptyCard}>
              <Bell size={40} color={FixNearColors.secondaryText} strokeWidth={1.6} />
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptySub}>
                Updates about your service requests, messages, and reviews will appear here.
              </Text>
            </View>
          ) : (
            notifications.map((item) => {
              const { Icon, color, bg } = getIconForType(item.type);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleNotificationPress(item)}
                  style={({ pressed }) => [
                    styles.notifCard,
                    !item.is_read && styles.notifCardUnread,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <View style={[styles.iconCircle, { backgroundColor: bg }]}>
                    <Icon size={18} color={color} strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.notifTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.notifTime}>
                        {formatRelativeTime(item.created_at)}
                      </Text>
                    </View>
                    <Text style={styles.notifBody}>{item.body}</Text>
                  </View>
                  {!item.is_read && <View style={styles.unreadDot} />}
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  header: {
    backgroundColor: FixNearColors.white,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FixNearColors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  headerSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 10,
  },
  emptyCard: {
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  emptySub: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 19,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: FixNearColors.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  notifCardUnread: {
    backgroundColor: '#F8FAFF',
    borderColor: '#BFDBFE',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    flex: 1,
  },
  notifTime: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
  },
  notifBody: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    lineHeight: 18,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: FixNearColors.primary,
    marginTop: 6,
  },
});
