import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, usePathname } from 'expo-router';
import {
  Home,
  Compass,
  Calendar,
  MessageCircle,
  User,
  Briefcase,
  LucideIcon,
} from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';

export type TabKey = 'home' | 'explore' | 'bookings' | 'messages' | 'profile';

/**
 * Bottom navigation bar with role-based navigation tabs.
 * Dynamically presents tabs for Customers vs. Service Providers
 * while preserving consistent styling, active highlights, and navigation.
 */
export function BottomNavigation() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { profile } = useAuth();

  const isProvider = profile?.account_type === 'Service Provider';

  const getActiveTab = (): TabKey => {
    if (pathname.startsWith('/explore')) return 'explore';
    if (pathname.startsWith('/bookings')) return 'bookings';
    if (pathname.startsWith('/messages')) return 'messages';
    if (pathname.startsWith('/profile')) return 'profile';
    return 'home';
  };

  const activeTab = getActiveTab();

  // Role-based navigation items
  const NAV_ITEMS: { key: TabKey; label: string; icon: LucideIcon }[] = isProvider
    ? [
        { key: 'home', label: 'Dashboard', icon: Home },
        { key: 'explore', label: 'Services', icon: Briefcase },
        { key: 'bookings', label: 'Requests', icon: Calendar },
        { key: 'messages', label: 'Messages', icon: MessageCircle },
        { key: 'profile', label: 'Profile', icon: User },
      ]
    : [
        { key: 'home', label: 'Home', icon: Home },
        { key: 'explore', label: 'Explore', icon: Compass },
        { key: 'bookings', label: 'Bookings', icon: Calendar },
        { key: 'messages', label: 'Messages', icon: MessageCircle },
        { key: 'profile', label: 'Profile', icon: User },
      ];

  const handlePress = (key: TabKey) => {
    switch (key) {
      case 'home':
        router.replace('/');
        break;
      case 'explore':
        router.replace('/explore');
        break;
      case 'bookings':
        router.replace('/bookings');
        break;
      case 'messages':
        router.replace('/messages');
        break;
      case 'profile':
        router.replace('/profile');
        break;
    }
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.navRow}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          const IconComponent = item.icon;
          const iconColor = isActive ? FixNearColors.primary : FixNearColors.secondaryText;

          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.label}
              onPress={() => handlePress(item.key)}
              style={({ pressed }) => [styles.tabButton, pressed && styles.tabButtonPressed]}
            >
              <View style={[styles.iconWrapper, isActive && styles.activeIconWrapper]}>
                <IconComponent size={22} color={iconColor} strokeWidth={isActive ? 2.4 : 2} />
                {item.key === 'messages' && (
                  <View
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 6,
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: '#EF4444',
                      borderWidth: 1.5,
                      borderColor: FixNearColors.white,
                    }}
                  />
                )}
              </View>
              <Text style={[styles.tabLabel, isActive ? styles.activeTabLabel : styles.inactiveTabLabel]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: FixNearColors.white,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 8,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  tabButtonPressed: { opacity: 0.7 },
  iconWrapper: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconWrapper: { backgroundColor: '#EFF6FF' },
  tabLabel: { fontSize: 12 },
  activeTabLabel: { fontWeight: '700', color: FixNearColors.primary },
  inactiveTabLabel: { fontWeight: '500', color: FixNearColors.secondaryText },
});
