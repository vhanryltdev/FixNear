import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ShieldCheck, DollarSign, Star, CalendarCheck } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';

const TRUST_POINTS = [
  {
    id: 'tp-1',
    icon: ShieldCheck,
    title: 'Verified Professionals',
    description: 'Specialists are identity-checked and validated for category experience.',
    iconBg: '#EFF6FF',
    iconColor: '#2563EB',
  },
  {
    id: 'tp-2',
    icon: DollarSign,
    title: 'Transparent Pricing',
    description: 'Upfront rates and service estimates before you book, no surprise charges.',
    iconBg: '#ECFDF5',
    iconColor: '#059669',
  },
  {
    id: 'tp-3',
    icon: Star,
    title: 'Authentic Customer Reviews',
    description: 'Real ratings and feedback submitted after verified job completions.',
    iconBg: '#FFFBEB',
    iconColor: '#D97706',
  },
  {
    id: 'tp-4',
    icon: CalendarCheck,
    title: 'Convenient Booking',
    description: 'Schedule repairs on your terms and communicate directly with providers.',
    iconBg: '#F5F3FF',
    iconColor: '#7C3AED',
  },
];

export function HomeWhyChoose() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Why Choose FixNear?</Text>
        <Text style={styles.subtitle}>
          The trusted way to connect with reliable local service experts
        </Text>
      </View>

      <View style={styles.grid}>
        {TRUST_POINTS.map((item) => {
          const Icon = item.icon;
          return (
            <View key={item.id} style={styles.itemCard}>
              <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                <Icon size={22} color={item.iconColor} strokeWidth={2.4} />
              </View>
              <View style={styles.itemTextCol}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemDesc}>{item.description}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: FixNearColors.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  header: {
    gap: 4,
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
    lineHeight: 17,
  },
  grid: {
    gap: 14,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTextCol: {
    flex: 1,
    gap: 3,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  itemDesc: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    lineHeight: 17,
  },
});
