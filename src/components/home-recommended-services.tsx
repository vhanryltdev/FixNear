import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router, RelativePathString } from 'expo-router';
import { Star, ShieldCheck, Clock, CalendarCheck } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';
import { RECOMMENDED_SERVICES, RecommendedService } from '@/constants/service-images';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';
import { UserAvatar } from '@/components/ui/UserAvatar';

interface HomeRecommendedServicesProps {
  onBookService?: (service: RecommendedService) => void;
}

export function HomeRecommendedServices({ onBookService }: HomeRecommendedServicesProps) {
  const handleBookNow = (service: RecommendedService) => {
    if (onBookService) {
      onBookService(service);
    } else {
      router.push({
        pathname: '/book' as RelativePathString,
        params: {
          serviceId: service.id,
          serviceName: service.name,
          category: service.category,
          price: service.startingPrice,
          imageUrl: service.imageUrl,
          providerId: service.providerId,
          providerName: service.providerName,
          providerAvatarUrl: service.providerAvatarUrl || '',
          rating: String(service.rating),
          reviewCount: String(service.reviewCount),
          duration: service.duration,
        },
      });
    }
  };

  const handleViewProfile = (providerId: string) => {
    router.push({
      pathname: '/providers/[id]',
      params: { id: providerId },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Recommended For You</Text>
          <Text style={styles.subtitle}>Top-rated packages with guaranteed availability</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}>
        {RECOMMENDED_SERVICES.map((item) => (
          <View key={item.id} style={styles.card}>
            {/* Service Image */}
            <View style={styles.imageContainer}>
              <ImageWithFallback
                source={{ uri: item.imageUrl }}
                style={styles.image}
                resizeMode="cover"
              />
              {/* Verified Badge Tag */}
              {item.verified && (
                <View style={styles.verifiedTag}>
                  <ShieldCheck size={12} color={FixNearColors.white} strokeWidth={2.5} />
                  <Text style={styles.verifiedTagText}>Verified Pro</Text>
                </View>
              )}
              {/* Duration Tag */}
              <View style={styles.durationTag}>
                <Clock size={11} color={FixNearColors.darkNavy} />
                <Text style={styles.durationTagText}>{item.duration}</Text>
              </View>
            </View>

            {/* Content Details */}
            <View style={styles.cardBody}>
              <Text style={styles.serviceName} numberOfLines={2}>
                {item.name}
              </Text>

              {/* Provider info with profile picture */}
              <View style={styles.providerRow}>
                <UserAvatar
                  url={item.providerAvatarUrl}
                  initials={item.providerInitials}
                  name={item.providerName}
                  size={26}
                  backgroundColor={FixNearColors.primary}
                />
                <View style={styles.providerInfoCol}>
                  <Text style={styles.providerName} numberOfLines={1}>
                    {item.providerName}
                  </Text>
                  {item.providerSpecialty ? (
                    <Text style={styles.providerSpecialty} numberOfLines={1}>
                      {item.providerSpecialty}
                    </Text>
                  ) : null}
                </View>
              </View>

              {/* Rating and Reviews */}
              <View style={styles.ratingRow}>
                <Star size={14} color={FixNearColors.starYellow} fill={FixNearColors.starYellow} />
                <Text style={styles.ratingValue}>{item.rating.toFixed(1)}</Text>
                <Text style={styles.reviewCount}>({item.reviewCount} reviews)</Text>
              </View>

              {/* Price and Book / View Profile Actions */}
              <View style={styles.priceRow}>
                <View>
                  <Text style={styles.priceLabel}>Starting from</Text>
                  <Text style={styles.priceValue}>{item.startingPrice}</Text>
                </View>

                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    onPress={() => handleViewProfile(item.providerId)}
                    style={({ pressed }) => [styles.viewProBtn, pressed && styles.bookBtnPressed]}>
                    <Text style={styles.viewProBtnText}>Profile</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleBookNow(item)}
                    style={({ pressed }) => [styles.bookBtn, pressed && styles.bookBtnPressed]}>
                    <CalendarCheck size={13} color={FixNearColors.white} strokeWidth={2.4} />
                    <Text style={styles.bookBtnText}>Book Now</Text>
                  </Pressable>
                </View>
              </View>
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
  scrollList: {
    gap: 14,
    paddingRight: 4,
  },
  card: {
    width: 250,
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  imageContainer: {
    width: '100%',
    height: 125,
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  verifiedTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(37, 99, 235, 0.9)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: FixNearColors.white,
  },
  durationTag: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  durationTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  cardBody: {
    padding: 12,
    gap: 6,
  },
  serviceName: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    lineHeight: 18,
    height: 36,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  providerInfoCol: {
    flex: 1,
  },
  providerName: {
    fontSize: 12,
    color: FixNearColors.darkNavy,
    fontWeight: '700',
  },
  providerSpecialty: {
    fontSize: 10,
    color: FixNearColors.secondaryText,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingValue: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  reviewCount: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
  },
  priceLabel: {
    fontSize: 10,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '800',
    color: FixNearColors.primary,
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  viewProBtn: {
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 8,
    justifyContent: 'center',
  },
  viewProBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  bookBtnPressed: {
    opacity: 0.85,
  },
  bookBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.white,
  },
});
