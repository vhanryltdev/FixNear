import React, { useRef } from 'react';
import { View, StyleSheet, FlatList, Dimensions, Image, Text, Pressable } from 'react-native';
import { FixNearColors, Spacing } from '@/constants/theme';

type BannerItem = {
  id: string;
  image: any; // require() for local asset
  title: string;
  description: string;
  cta: string;
  onPress: () => void;
};

export const BannerCarousel: React.FC<{ items: BannerItem[] }> = ({ items }) => {
  const { width } = Dimensions.get('window');
  const flatListRef = useRef<FlatList>(null);

  return (
    <FlatList
      ref={flatListRef}
      data={items}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Pressable onPress={item.onPress} style={styles.slide}>
          <Image source={item.image} style={[styles.image, { width: width - Spacing.two * 2 }]} />
          <View style={styles.overlay} />
          <View style={styles.textContainer}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
            <Pressable style={styles.ctaButton} onPress={item.onPress}>
              <Text style={styles.ctaText}>{item.cta}</Text>
            </Pressable>
          </View>
        </Pressable>
      )}
    />
  );
};

const styles = StyleSheet.create({
  slide: {
    marginHorizontal: Spacing.two,
    borderRadius: Spacing.four,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    height: 180,
    resizeMode: 'cover',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  textContainer: {
    position: 'absolute',
    bottom: Spacing.three,
    left: Spacing.three,
    right: Spacing.three,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.one,
  },
  description: {
    color: '#fff',
    fontSize: 14,
    marginBottom: Spacing.two,
  },
  ctaButton: {
    backgroundColor: FixNearColors.primary,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.one,
    alignSelf: 'flex-start',
  },
  ctaText: {
    color: '#fff',
    fontWeight: '600',
  },
});
