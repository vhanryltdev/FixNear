import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { ShieldCheck, ChevronRight, Star, MapPin } from 'lucide-react-native';
import { router } from 'expo-router';

import { FixNearColors } from '@/constants/theme';
import { MOCK_PROVIDERS } from '@/constants/mock-data';
import { ServiceProvider } from '@/types/provider';
import { UserAvatar } from '@/components/ui/UserAvatar';

interface NearbyProfessionalsProps {
  onExplorePress?: () => void;
  onViewProfile?: (provider: ServiceProvider) => void;
}

export function NearbyProfessionals({
  onExplorePress,
  onViewProfile,
}: NearbyProfessionalsProps) {
  const topProviders = MOCK_PROVIDERS.slice(0, 5);

  const handleProfileClick = (pro: ServiceProvider) => {
    if (onViewProfile) {
      onViewProfile(pro);
    } else {
      router.push({
        pathname: '/providers/[id]',
        params: { id: pro.id },
      });
    }
  };

  const handleSeeAll = () => {
    if (onExplorePress) {
      onExplorePress();
    } else {
      router.push('/explore');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Nearby Professionals</Text>
          <Text style={styles.subtitle}>Verified experts available in your area</Text>
        </View>
        <Pressable
          onPress={handleSeeAll}
          style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}>
          <Text style={styles.seeAllText}>See All</Text>
          <ChevronRight size={14} color={FixNearColors.primary} strokeWidth={2.5} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}>
        {topProviders.map((pro) => (
          <View key={pro.id} style={styles.proCard}>
            {/* Top row: Avatar & Availability */}
            <View style={styles.cardTop}>
              <View style={styles.avatarWrapper}>
                <UserAvatar
                  url={pro.avatarUrl}
                  initials={pro.initials}
                  size={48}
                  backgroundColor={pro.avatarColor}
                />
                {pro.verified && (
                  <View style={styles.verifiedIconBadge}>
                    <ShieldCheck size={11} color={FixNearColors.white} strokeWidth={3} />
                  </View>
                )}
              </View>

              <View
                style={[
                  styles.availBadge,
                  pro.availability === 'Available Now'
                    ? styles.availBadgeNow
                    : styles.availBadgeToday,
                ]}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor:
                        pro.availability === 'Available Now'
                          ? FixNearColors.successGreen
                          : FixNearColors.primary,
                    },
                  ]}
                />
                <Text style={styles.availText}>{pro.availability}</Text>
              </View>
            </View>

            {/* Name & Specialty */}
            <View style={styles.nameSection}>
              <View style={styles.nameRow}>
                <Text style={styles.nameText} numberOfLines={1}>
                  {pro.name}
                </Text>
              </View>
              <Text style={styles.specText} numberOfLines={1}>
                {pro.specialization}
              </Text>
            </View>

            {/* Rating & Location */}
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Star size={13} color={FixNearColors.starYellow} fill={FixNearColors.starYellow} />
                <Text style={styles.ratingText}>{pro.rating.toFixed(1)}</Text>
                <Text style={styles.reviewCount}>({pro.reviewCount})</Text>
              </View>
              <View style={styles.metaItem}>
                <MapPin size={12} color={FixNearColors.secondaryText} />
                <Text style={styles.locText} numberOfLines={1}>
                  {pro.location}
                </Text>
              </View>
            </View>

            {/* Hourly Rate & View Profile */}
            <View style={styles.cardFooter}>
              <Text style={styles.rateText}>{pro.hourlyRate}</Text>
              <Pressable
                onPress={() => handleProfileClick(pro)}
                style={({ pressed }) => [styles.viewBtn, pressed && styles.viewBtnPressed]}>
                <Text style={styles.viewBtnText}>View Profile</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
  scrollList: {
    gap: 14,
    paddingRight: 4,
  },
  proCard: {
    width: 220,
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 14,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  avatarWrapper: {
    position: 'relative',
    width: 48,
    height: 48,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatarText: {
    color: FixNearColors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  verifiedIconBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: FixNearColors.primary,
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: FixNearColors.white,
  },
  availBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 12,
  },
  availBadgeNow: {
    backgroundColor: '#ECFDF5',
  },
  availBadgeToday: {
    backgroundColor: '#EFF6FF',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  availText: {
    fontSize: 10,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  nameSection: {
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nameText: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  specText: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  reviewCount: {
    fontSize: 10,
    color: FixNearColors.secondaryText,
  },
  locText: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    maxWidth: 90,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
  },
  rateText: {
    fontSize: 13,
    fontWeight: '800',
    color: FixNearColors.primary,
  },
  viewBtn: {
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  viewBtnPressed: {
    backgroundColor: '#DBEAFE',
  },
  viewBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
});
