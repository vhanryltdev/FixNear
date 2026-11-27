import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Sparkles } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';
import { PROMO_BANNERS } from '@/constants/service-images';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';

interface HomeBannerCarouselProps {
  onBannerPress?: (categoryId: string) => void;
}

export function HomeBannerCarousel({ onBannerPress }: HomeBannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollViewRef = useRef<any>(null);
  const screenWidth = Dimensions.get('window').width;
  const bannerWidth = Math.min(screenWidth - 40, 760);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollOffset / (bannerWidth + 12));
    if (index >= 0 && index < PROMO_BANNERS.length) {
      setActiveIndex(index);
    }
  };

  const handlePress = (banner: (typeof PROMO_BANNERS)[0]) => {
    if (onBannerPress) {
      onBannerPress(banner.category);
    } else {
      router.push({
        pathname: '/services/[id]',
        params: { id: banner.category },
      });
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled={false}
        decelerationRate="fast"
        snapToInterval={bannerWidth + 12}
        snapToAlignment="center"
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}>
        {PROMO_BANNERS.map((banner) => (
          <Pressable
            key={banner.id}
            onPress={() => handlePress(banner)}
            style={({ pressed }) => [
              styles.bannerCard,
              { width: bannerWidth },
              pressed && styles.bannerPressed,
            ]}>
            {/* Background Image */}
            <ImageWithFallback
              source={{ uri: banner.imageUrl }}
              style={styles.bannerImage}
              containerStyle={StyleSheet.absoluteFill}
              resizeMode="cover"
            />

            {/* Gradient / Dark overlay */}
            <View style={styles.overlay} />

            {/* Banner Content */}
            <View style={styles.contentCol}>
              <View style={styles.tagBadge}>
                <Sparkles size={12} color="#FBBF24" />
                <Text style={styles.tagText}>{banner.tag}</Text>
              </View>

              <Text style={styles.titleText}>{banner.title}</Text>
              <Text style={styles.subtitleText}>{banner.subtitle}</Text>

              <View style={styles.ctaButton}>
                <Text style={styles.ctaText}>{banner.cta}</Text>
                <ArrowRight size={14} color={FixNearColors.white} strokeWidth={2.4} />
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Pagination Dots */}
      <View style={styles.dotsRow}>
        {PROMO_BANNERS.map((banner, index) => (
          <View
            key={banner.id}
            style={[
              styles.dot,
              activeIndex === index ? styles.activeDot : styles.inactiveDot,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    width: '100%',
  },
  scrollContent: {
    gap: 12,
    paddingVertical: 4,
  },
  bannerCard: {
    height: 180,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 18,
    backgroundColor: FixNearColors.darkNavy,
  },
  bannerPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
  },
  contentCol: {
    gap: 6,
    zIndex: 2,
    maxWidth: '85%',
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  titleText: {
    fontSize: 20,
    fontWeight: '800',
    color: FixNearColors.white,
    letterSpacing: -0.4,
  },
  subtitleText: {
    fontSize: 13,
    color: '#E2E8F0',
    lineHeight: 18,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 4,
    shadowColor: FixNearColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  ctaText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  activeDot: {
    width: 22,
    backgroundColor: FixNearColors.primary,
  },
  inactiveDot: {
    width: 6,
    backgroundColor: '#CBD5E1',
  },
});
