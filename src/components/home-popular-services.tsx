import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';
import { SERVICE_PHOTOS } from '@/constants/service-images';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';

interface PopularServiceItem {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
  startingPrice: string;
}

const POPULAR_SERVICES_LIST: PopularServiceItem[] = [
  {
    id: 'pop-1',
    name: 'House Cleaning',
    category: 'home',
    imageUrl: SERVICE_PHOTOS.cleaning,
    startingPrice: 'From $35',
  },
  {
    id: 'pop-2',
    name: 'Aircon Repair',
    category: 'ac',
    imageUrl: SERVICE_PHOTOS.acRepair,
    startingPrice: 'From $45',
  },
  {
    id: 'pop-3',
    name: 'Plumbing Service',
    category: 'plumbing',
    imageUrl: SERVICE_PHOTOS.plumbing,
    startingPrice: 'From $40',
  },
  {
    id: 'pop-4',
    name: 'Electrical Fix',
    category: 'electrical',
    imageUrl: SERVICE_PHOTOS.electrical,
    startingPrice: 'From $45',
  },
  {
    id: 'pop-5',
    name: 'Washing Machine',
    category: 'appliances',
    imageUrl: SERVICE_PHOTOS.washingMachine,
    startingPrice: 'From $50',
  },
  {
    id: 'pop-6',
    name: 'Refrigerator Fix',
    category: 'appliances',
    imageUrl: SERVICE_PHOTOS.refrigerator,
    startingPrice: 'From $55',
  },
  {
    id: 'pop-7',
    name: 'Motorcycle Service',
    category: 'motorcycles',
    imageUrl: SERVICE_PHOTOS.motorcycle,
    startingPrice: 'From $30',
  },
  {
    id: 'pop-8',
    name: 'Computer Repair',
    category: 'computers',
    imageUrl: SERVICE_PHOTOS.computer,
    startingPrice: 'From $40',
  },
];

export function HomePopularServices() {
  const handleServiceClick = (category: string) => {
    router.push({
      pathname: '/services/[id]',
      params: { id: category },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Popular Services</Text>
          <Text style={styles.subtitle}>Most requested services this week</Text>
        </View>
        <Pressable
          onPress={() => router.push('/explore')}
          style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}>
          <Text style={styles.seeAllText}>See All</Text>
          <ChevronRight size={14} color={FixNearColors.primary} strokeWidth={2.5} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}>
        {POPULAR_SERVICES_LIST.map((service) => (
          <Pressable
            key={service.id}
            onPress={() => handleServiceClick(service.category)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
            <View style={styles.imageContainer}>
              <ImageWithFallback
                source={{ uri: service.imageUrl }}
                style={styles.image}
                resizeMode="cover"
              />
            </View>
            <View style={styles.contentBox}>
              <Text style={styles.serviceName} numberOfLines={1}>
                {service.name}
              </Text>
              <Text style={styles.priceText}>{service.startingPrice}</Text>
            </View>
          </Pressable>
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
    alignItems: 'flex-end',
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
    gap: 12,
    paddingRight: 4,
  },
  card: {
    width: 120,
    backgroundColor: FixNearColors.white,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: FixNearColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  imageContainer: {
    width: '100%',
    height: 85,
    backgroundColor: '#E2E8F0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  contentBox: {
    padding: 8,
    gap: 3,
  },
  serviceName: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  priceText: {
    fontSize: 11,
    fontWeight: '600',
    color: FixNearColors.primary,
  },
});
