import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';

import { FixNearColors } from '@/constants/theme';
import { CATEGORY_IMAGES } from '@/constants/service-images';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';

interface CategoryGridItem {
  id: string;
  name: string;
  imageUrl: string;
  count: string;
}

const CATEGORIES_DATA: CategoryGridItem[] = [
  {
    id: 'cars',
    name: 'Cars & Automotive',
    imageUrl: CATEGORY_IMAGES.cars,
    count: '24 Pros',
  },
  {
    id: 'appliances',
    name: 'Appliances',
    imageUrl: CATEGORY_IMAGES.appliances,
    count: '38 Pros',
  },
  {
    id: 'home',
    name: 'Home & House',
    imageUrl: CATEGORY_IMAGES.home,
    count: '52 Pros',
  },
  {
    id: 'motorcycles',
    name: 'Motorcycles',
    imageUrl: CATEGORY_IMAGES.motorcycles,
    count: '19 Pros',
  },
  {
    id: 'electronics',
    name: 'Electronics',
    imageUrl: CATEGORY_IMAGES.electronics,
    count: '31 Pros',
  },
  {
    id: 'computers',
    name: 'PC & Computers',
    imageUrl: CATEGORY_IMAGES.computers,
    count: '27 Pros',
  },
];

export function HomeCategoriesGrid() {
  const handleCategoryPress = (categoryId: string) => {
    router.push({
      pathname: '/services/[id]',
      params: { id: categoryId },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Service Categories</Text>
          <Text style={styles.subtitle}>Explore certified specialists by domain</Text>
        </View>
        <Text style={styles.badge}>6 Categories</Text>
      </View>

      <View style={styles.grid}>
        {CATEGORIES_DATA.map((cat) => (
          <Pressable
            key={cat.id}
            onPress={() => handleCategoryPress(cat.id)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
            {/* Background Photography */}
            <ImageWithFallback
              source={{ uri: cat.imageUrl }}
              style={styles.image}
              containerStyle={StyleSheet.absoluteFill}
              resizeMode="cover"
            />

            {/* Dark overlay for clean typography readability */}
            <View style={styles.overlay} />

            {/* Category Text & Count */}
            <View style={styles.cardContent}>
              <Text style={styles.categoryName} numberOfLines={2}>
                {cat.name}
              </Text>
              <View style={styles.countPill}>
                <Text style={styles.countText}>{cat.count}</Text>
              </View>
            </View>
          </Pressable>
        ))}
      </View>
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
  badge: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.primary,
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    height: 110,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 10,
    backgroundColor: FixNearColors.darkNavy,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  image: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  cardContent: {
    zIndex: 2,
    gap: 4,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.white,
    letterSpacing: -0.2,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  countPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
    color: FixNearColors.white,
  },
});
