import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, RelativePathString } from 'expo-router';
import { Sparkles, ChevronRight } from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { HomeHeader } from '@/components/home-header';
import { SearchBar } from '@/components/search-bar';
import { HomeBannerCarousel } from '@/components/home-banner-carousel';
import { HomePopularServices } from '@/components/home-popular-services';
import { HomeCategoriesGrid } from '@/components/home-categories-grid';
import { HomeRecommendedServices } from '@/components/home-recommended-services';
import { NearbyProfessionals } from '@/components/nearby-professionals';
import { HomeRecentWork } from '@/components/home-recent-work';
import { HomeWhyChoose } from '@/components/home-why-choose';
import { BottomNavigation } from '@/components/bottom-navigation';
import { RecommendedService } from '@/constants/service-images';
import { ServiceProvider } from '@/types/provider';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('Downtown, Metro');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  };

  const handleSearchSubmit = () => {
    router.push({
      pathname: '/search',
      params: searchQuery.trim() ? { q: searchQuery.trim() } : {},
    });
  };

  const handleBookService = (service: RecommendedService) => {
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
  };

  const handleViewProviderProfile = (provider: ServiceProvider) => {
    router.push({
      pathname: '/providers/[id]',
      params: { id: provider.id },
    });
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: 110, // Comfortable clearance for BottomNavigation
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={FixNearColors.primary}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.centerWrapper}>
          {/* Section A: Location Header */}
          <HomeHeader
            selectedLocation={selectedLocation}
            onLocationChange={setSelectedLocation}
          />

          {/* Section B: Search Bar */}
          <View style={styles.searchSection}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchSubmit}
              onFocus={() => router.push('/search')}
              onFilterPress={() =>
                router.push({ pathname: '/search', params: { openFilters: 'true' } })
              }
              placeholder="What service do you need?"
            />
          </View>

          {/* Smart Problem Finder Banner */}
          <Pressable
            onPress={() => router.push('/problem-finder')}
            style={({ pressed }) => [styles.problemBanner, pressed && styles.problemBannerPressed]}
            accessibilityRole="button"
            accessibilityLabel="Open Smart Problem Finder"
          >
            <View style={styles.problemBannerIcon}>
              <Sparkles size={20} color={FixNearColors.white} strokeWidth={2.4} />
            </View>
            <View style={styles.problemBannerTextCol}>
              <Text style={styles.problemBannerTitle}>What&apos;s the problem today?</Text>
              <Text style={styles.problemBannerSub}>
                Tell us what needs fixing. We&apos;ll match you with the right pro.
              </Text>
            </View>
            <ChevronRight size={20} color={FixNearColors.primary} strokeWidth={2.5} />
          </Pressable>

          {/* Section C: Promotional Banner Carousel */}
          <HomeBannerCarousel />

          {/* Section D: Popular Services */}
          <HomePopularServices />

          {/* Section E: Service Categories (6 Image-Based Cards) */}
          <HomeCategoriesGrid />

          {/* Section F: Recommended for You */}
          <HomeRecommendedServices onBookService={handleBookService} />

          {/* Section G: Nearby Professionals */}
          <NearbyProfessionals
            onExplorePress={() => router.push('/explore')}
            onViewProfile={handleViewProviderProfile}
          />

          {/* Section H: Recent Work From Professionals */}
          <HomeRecentWork />

          {/* Section I: Why Choose FixNear? Trust Section */}
          <HomeWhyChoose />
        </View>
      </ScrollView>

      {/* Persistent Bottom Navigation */}
      <BottomNavigation />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 24,
  },
  searchSection: {
    width: '100%',
  },
  problemBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: FixNearColors.primaryMuted,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  problemBannerPressed: {
    opacity: 0.85,
  },
  problemBannerIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: FixNearColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  problemBannerTextCol: {
    flex: 1,
    gap: 2,
  },
  problemBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  problemBannerSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    lineHeight: 16,
  },
});
