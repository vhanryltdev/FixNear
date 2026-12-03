import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Search,
  Filter,
  Car,
  Bike,
  Settings,
  Home,
  Zap,
  Monitor,
  Star,
  MapPin,
  ChevronRight,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { SearchBar } from '@/components/search-bar';
import { BottomNavigation } from '@/components/bottom-navigation';
import { MOCK_PROVIDERS } from '@/constants/mock-data';
import { ServiceProvider } from '@/types/provider';
import { PublicProviderMap } from '@/components/public-provider-map';

interface CategoryFilterItem {
  id: string;
  name: string;
  icon: React.ComponentType<{ size: number; color: string; strokeWidth: number }>;
}

const CATEGORIES: CategoryFilterItem[] = [
  { id: 'all', name: 'All Services', icon: Search },
  { id: 'cars', name: 'Cars', icon: Car },
  { id: 'motorcycles', name: 'Motorcycles', icon: Bike },
  { id: 'appliances', name: 'Appliances', icon: Settings },
  { id: 'home', name: 'House', icon: Home },
  { id: 'electronics', name: 'Electronics', icon: Zap },
  { id: 'computers', name: 'CP & Computer', icon: Monitor },
];

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredProviders = MOCK_PROVIDERS.filter((provider) => {
    const matchesSearch =
      provider.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      provider.specialization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      provider.location.toLowerCase().includes(searchQuery.toLowerCase());

    if (selectedCategory === 'all') {
      return matchesSearch;
    }

    // Map categories if needed
    const cat = provider.category.toLowerCase();
    const matchesCat =
      cat === selectedCategory ||
      (selectedCategory === 'appliances' && (cat === 'appliance' || cat === 'ac')) ||
      (selectedCategory === 'home' && (cat === 'plumbing' || cat === 'electrical'));

    return matchesSearch && matchesCat;
  });

  const handleProviderPress = (provider: ServiceProvider) => {
    router.push({
      pathname: '/providers/[id]',
      params: { id: provider.id },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Explore Services</Text>
          <Text style={styles.headerSubtitle}>
            Find licensed professionals and repair specialists near you.
          </Text>

          <View style={styles.searchWrapper}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by service, pro, or location..."
            />
          </View>
        </View>

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryPills}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const Icon = cat.icon;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.pill,
                  isSelected ? styles.pillActive : styles.pillInactive,
                ]}
              >
                <Icon
                  size={15}
                  color={isSelected ? FixNearColors.white : FixNearColors.secondaryText}
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.pillText,
                    isSelected ? styles.pillTextActive : styles.pillTextInactive,
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Results List */}
      <ScrollView
        style={styles.resultsList}
        contentContainerStyle={[
          styles.resultsContent,
          { paddingBottom: Math.max(insets.bottom, 120) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <PublicProviderMap />
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {filteredProviders.length} professional{filteredProviders.length === 1 ? '' : 's'} available
          </Text>
        </View>

        {filteredProviders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Filter size={40} color={FixNearColors.secondaryText} strokeWidth={1.5} />
            <Text style={styles.emptyTitle}>No professionals found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search terms or selecting a different category.
            </Text>
          </View>
        ) : (
          filteredProviders.map((item) => (
            <Pressable
              key={item.id}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => handleProviderPress(item)}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.avatar,
                    { backgroundColor: item.avatarColor || FixNearColors.primary },
                  ]}
                >
                  <Text style={styles.avatarText}>{item.initials}</Text>
                </View>

                <View style={styles.proInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.proName}>{item.name}</Text>
                    {item.verified && (
                      <View style={styles.verifiedBadge}>
                        <Text style={styles.verifiedText}>Vetted</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.specialization} numberOfLines={1}>
                    {item.specialization}
                  </Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Star size={14} color="#F59E0B" fill="#F59E0B" />
                  <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
                  <Text style={styles.reviewCount}>({item.reviewCount})</Text>
                </View>

                <View style={styles.metaItem}>
                  <MapPin size={14} color={FixNearColors.secondaryText} />
                  <Text style={styles.metaText}>{item.distance}</Text>
                </View>

                <View style={styles.priceItem}>
                  <Text style={styles.priceText}>{item.hourlyRate}</Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.availabilityPill}>
                  <View style={styles.statusDot} />
                  <Text style={styles.availabilityText}>{item.availability}</Text>
                </View>
                <View style={styles.viewBtn}>
                  <Text style={styles.viewBtnText}>View Services</Text>
                  <ChevronRight size={15} color={FixNearColors.primary} />
                </View>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>

      <BottomNavigation />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  header: {
    backgroundColor: FixNearColors.white,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    paddingBottom: 12,
  },
  headerContent: {
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  headerSubtitle: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    marginTop: 2,
    marginBottom: 12,
  },
  searchWrapper: {
    marginBottom: 8,
  },
  categoryPills: {
    paddingHorizontal: 16,
    gap: 8,
    paddingTop: 4,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillActive: {
    backgroundColor: FixNearColors.primary,
    borderColor: FixNearColors.primary,
  },
  pillInactive: {
    backgroundColor: FixNearColors.background,
    borderColor: FixNearColors.border,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pillTextActive: {
    color: FixNearColors.white,
  },
  pillTextInactive: {
    color: FixNearColors.darkNavy,
  },
  resultsList: {
    flex: 1,
  },
  resultsContent: {
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  resultsHeader: {
    paddingVertical: 4,
  },
  resultsCount: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  card: {
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
    gap: 12,
  },
  cardPressed: {
    opacity: 0.9,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: FixNearColors.white,
    fontSize: 18,
    fontWeight: '700',
  },
  proInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  proName: {
    fontSize: 16,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  verifiedBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
  },
  specialization: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: FixNearColors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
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
  reviewCount: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  metaText: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  priceItem: {
    marginLeft: 'auto',
  },
  priceText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  availabilityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  availabilityText: {
    fontSize: 11,
    fontWeight: '600',
    color: FixNearColors.primary,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.primary,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 18,
  },
});
