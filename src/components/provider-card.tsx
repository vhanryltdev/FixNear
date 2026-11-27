import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Star, MapPin, Briefcase, ShieldCheck } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';
import { ServiceProvider } from '@/types/provider';
import { UserAvatar } from '@/components/ui/UserAvatar';

interface ProviderCardProps {
  provider: ServiceProvider;
  onViewProfile?: (provider: ServiceProvider) => void;
}

/**
 * Reusable Provider Card component for service listings.
 * Displays provider avatar, name, verified badge, rating, completed jobs,
 * location, availability status, and View Profile button.
 */
export function ProviderCard({ provider, onViewProfile }: ProviderCardProps) {
  const isAvailableNow = provider.availability === 'Available Now';

  return (
    <View style={styles.card}>
      {/* Top Header: Avatar, Name, Specialization & Availability */}
      <View style={styles.topRow}>
        {/* Profile Avatar with Photo / Initials */}
        <View style={styles.avatarWrapper}>
          <UserAvatar
            url={provider.avatarUrl}
            initials={provider.initials}
            name={provider.name}
            size={52}
            backgroundColor={provider.avatarColor}
          />
          {provider.verified && (
            <View style={styles.verifiedIconBadge}>
              <ShieldCheck size={12} color={FixNearColors.white} strokeWidth={2.8} />
            </View>
          )}
        </View>

        {/* Name and Specialization */}
        <View style={styles.infoCol}>
          <View style={styles.nameRow}>
            <Text style={styles.nameText} numberOfLines={1}>
              {provider.name}
            </Text>
            {provider.verified && (
              <View style={styles.verifiedTextBadge}>
                <Text style={styles.verifiedLabel}>Verified</Text>
              </View>
            )}
          </View>
          <Text style={styles.specializationText} numberOfLines={1}>
            {provider.specialization}
          </Text>
          <Text style={styles.hourlyRateText}>{provider.hourlyRate}</Text>
        </View>
      </View>

      {/* Stats Row: Rating, Completed Jobs, Location */}
      <View style={styles.metaRow}>
        {/* Rating */}
        <View style={styles.metaItem}>
          <Star size={15} color={FixNearColors.starYellow} fill={FixNearColors.starYellow} />
          <Text style={styles.ratingText}>{provider.rating.toFixed(1)}</Text>
          <Text style={styles.reviewCountText}>({provider.reviewCount})</Text>
        </View>

        <Text style={styles.dotDivider}>•</Text>

        {/* Completed Jobs */}
        <View style={styles.metaItem}>
          <Briefcase size={14} color={FixNearColors.secondaryText} strokeWidth={2} />
          <Text style={styles.metaText}>{provider.completedJobs} jobs</Text>
        </View>

        <Text style={styles.dotDivider}>•</Text>

        {/* Location & Distance */}
        <View style={styles.metaItem}>
          <MapPin size={14} color={FixNearColors.secondaryText} strokeWidth={2} />
          <Text style={styles.metaText} numberOfLines={1}>
            {provider.location}
          </Text>
        </View>
      </View>

      {/* Footer: Availability Pill & View Profile Button */}
      <View style={styles.footerRow}>
        {/* Availability Badge */}
        <View style={[styles.availabilityPill, isAvailableNow && styles.availabilityPillNow]}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isAvailableNow ? FixNearColors.successGreen : FixNearColors.primary },
            ]}
          />
          <Text
            style={[
              styles.availabilityText,
              isAvailableNow && styles.availabilityTextNow,
            ]}>
            {provider.availability}
          </Text>
        </View>

        {/* View Profile Button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View profile for ${provider.name}`}
          onPress={() => onViewProfile?.(provider)}
          style={({ pressed }) => [
            styles.viewProfileBtn,
            pressed && styles.viewProfileBtnPressed,
          ]}>
          <Text style={styles.viewProfileBtnText}>View Profile</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrapper: {
    position: 'relative',
    width: 52,
    height: 52,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatarText: {
    color: FixNearColors.white,
    fontSize: 18,
    fontWeight: '700',
  },
  verifiedIconBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: FixNearColors.primary,
    borderRadius: 8,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: FixNearColors.white,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameText: {
    fontSize: 16,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  verifiedTextBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: FixNearColors.primary,
  },
  specializationText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  hourlyRateText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.primary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FixNearColors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  reviewCountText: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  dotDivider: {
    color: FixNearColors.border,
    fontSize: 14,
  },
  metaText: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  availabilityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  availabilityPillNow: {
    backgroundColor: '#ECFDF5',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  availabilityText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.primary,
  },
  availabilityTextNow: {
    color: FixNearColors.successGreen,
  },
  viewProfileBtn: {
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewProfileBtnPressed: {
    opacity: 0.85,
  },
  viewProfileBtnText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '600',
  },
});

