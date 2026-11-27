import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Search,
  SlidersHorizontal,
  X,
  Users,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { SERVICE_CATEGORIES, MOCK_PROVIDERS } from '@/constants/mock-data';
import { ProviderCard } from '@/components/provider-card';
import { ServiceProvider } from '@/types/provider';

type FilterMode = 'all' | 'available_now' | 'top_rated';

/**
 * Task 2: Service Listing Screen
 * Route: /services/[id]
 *
 * Displays service category header with back button, search bar with filter button,
 * and realistic list of service provider cards.
 */
export default function ServiceListingScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterMode>('all');
  const [showFilterPills, setShowFilterPills] = useState(false);

  // Retrieve current category metadata or fallback gracefully
  const categoryKey = (id || '').toLowerCase();
  const categoryMeta = SERVICE_CATEGORIES[categoryKey];
  const categoryTitle = categoryMeta ? categoryMeta.title : 'Service Professionals';

  // Filter providers by category, search query, and active filter pill
  const filteredProviders = useMemo(() => {
    return MOCK_PROVIDERS.filter((pro) => {
      // 1. Category match (if a specific category is selected)
      const matchesCategory = categoryMeta ? pro.category === categoryKey : true;
      if (!matchesCategory) return false;

      // 2. Search query match
      if (searchQuery.trim().length > 0) {
        const query = searchQuery.toLowerCase();
        const matchesName = pro.name.toLowerCase().includes(query);
        const matchesSpec = pro.specialization.toLowerCase().includes(query);
        const matchesLoc = pro.location.toLowerCase().includes(query);
        if (!matchesName && !matchesSpec && !matchesLoc) return false;
      }

      // 3. Filter mode
      if (activeFilter === 'available_now') {
        return pro.availability === 'Available Now';
      }
      if (activeFilter === 'top_rated') {
        return pro.rating >= 4.9;
      }

      return true;
    });
  }, [categoryKey, categoryMeta, searchQuery, activeFilter]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleViewProfile = (provider: ServiceProvider) => {
    router.push({
      pathname: '/providers/[id]',
      params: { id: provider.id },
    });
  };

  return (
    <View style={styles.screen}>
      {/* Header with Back button, Title, and Search Icon */}
      <View style={[styles.headerContainer, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerContent}>
          {/* Back Button */}
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Go back to home"
            style={({ pressed }) => [styles.iconButton, pressed && styles.buttonPressed]}>
            <ArrowLeft size={22} color={FixNearColors.darkNavy} strokeWidth={2.2} />
          </Pressable>

          {/* Screen Title */}
          <View style={styles.titleWrapper}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {categoryTitle}
            </Text>
            {categoryMeta && (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {filteredProviders.length} nearby pro{filteredProviders.length === 1 ? '' : 's'}
              </Text>
            )}
          </View>

          {/* Header Action: Search/Filter Toggle */}
          <Pressable
            onPress={() => setShowFilterPills((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel="Filter options"
            style={({ pressed }) => [
              styles.iconButton,
              showFilterPills && styles.iconButtonActive,
              pressed && styles.buttonPressed,
            ]}>
            <SlidersHorizontal
              size={20}
              color={showFilterPills ? FixNearColors.primary : FixNearColors.darkNavy}
              strokeWidth={2}
            />
          </Pressable>
        </View>

        {/* Search Input and Filter Button Row */}
        <View style={styles.searchRow}>
          <View style={styles.searchInputContainer}>
            <Search size={18} color={FixNearColors.secondaryText} strokeWidth={2} style={styles.searchIcon} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search professionals..."
              placeholderTextColor={FixNearColors.secondaryText}
              style={styles.searchInput}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => setSearchQuery('')}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                style={styles.clearSearchBtn}>
                <X size={16} color={FixNearColors.secondaryText} strokeWidth={2.2} />
              </Pressable>
            )}
          </View>

          {/* Quick Filter Toggle Button */}
          <Pressable
            onPress={() => setShowFilterPills((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel="Filter list"
            style={({ pressed }) => [
              styles.filterBtn,
              (showFilterPills || activeFilter !== 'all') && styles.filterBtnActive,
              pressed && styles.buttonPressed,
            ]}>
            <SlidersHorizontal
              size={18}
              color={
                showFilterPills || activeFilter !== 'all'
                  ? FixNearColors.white
                  : FixNearColors.darkNavy
              }
              strokeWidth={2}
            />
          </Pressable>
        </View>

        {/* Expandable Filter Chips */}
        {showFilterPills && (
          <View style={styles.filterPillsRow}>
            <Pressable
              onPress={() => setActiveFilter('all')}
              style={[
                styles.filterPill,
                activeFilter === 'all' && styles.filterPillActive,
              ]}>
              <Text
                style={[
                  styles.filterPillText,
                  activeFilter === 'all' && styles.filterPillTextActive,
                ]}>
                All Pros
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveFilter('available_now')}
              style={[
                styles.filterPill,
                activeFilter === 'available_now' && styles.filterPillActive,
              ]}>
              <Text
                style={[
                  styles.filterPillText,
                  activeFilter === 'available_now' && styles.filterPillTextActive,
                ]}>
                Available Now
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveFilter('top_rated')}
              style={[
                styles.filterPill,
                activeFilter === 'top_rated' && styles.filterPillActive,
              ]}>
              <Text
                style={[
                  styles.filterPillText,
                  activeFilter === 'top_rated' && styles.filterPillTextActive,
                ]}>
                Top Rated (4.9+)
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Provider Listings */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 20 },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.centerWrapper}>
          {/* Category Description Banner */}
          {categoryMeta && (
            <View style={styles.categoryBanner}>
              <Text style={styles.categoryDescText}>{categoryMeta.description}</Text>
            </View>
          )}

          {/* Section Header with count */}
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsCountText}>
              {filteredProviders.length} Specialist{filteredProviders.length === 1 ? '' : 's'} Ready to Help
            </Text>
            {activeFilter !== 'all' && (
              <Pressable onPress={() => setActiveFilter('all')}>
                <Text style={styles.resetFilterText}>Reset filter</Text>
              </Pressable>
            )}
          </View>

          {/* List of Provider Cards */}
          {filteredProviders.length > 0 ? (
            <View style={styles.providersList}>
              {filteredProviders.map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  onViewProfile={handleViewProfile}
                />
              ))}
            </View>
          ) : (
            /* Empty State */
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconWrapper}>
                <Users size={32} color={FixNearColors.secondaryText} strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>No professionals found</Text>
              <Text style={styles.emptySubtitle}>
                Try adjusting your search query or removing active filters to see more local providers.
              </Text>
              <Pressable
                onPress={() => {
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
                style={styles.clearFiltersBtn}>
                <Text style={styles.clearFiltersBtnText}>Clear Search & Filters</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  headerContainer: {
    backgroundColor: FixNearColors.white,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 2,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: FixNearColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  iconButtonActive: {
    backgroundColor: '#EFF6FF',
    borderColor: FixNearColors.primary,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  titleWrapper: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  headerSubtitle: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: FixNearColors.darkNavy,
    padding: 0,
  },
  clearSearchBtn: {
    padding: 2,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBtnActive: {
    backgroundColor: FixNearColors.primary,
    borderColor: FixNearColors.primary,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  filterPillActive: {
    backgroundColor: FixNearColors.primary,
    borderColor: FixNearColors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  filterPillTextActive: {
    color: FixNearColors.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 14,
  },
  categoryBanner: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  categoryDescText: {
    fontSize: 13,
    color: FixNearColors.primary,
    fontWeight: '500',
    lineHeight: 18,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
    marginTop: 2,
  },
  resultsCountText: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  resetFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.primary,
  },
  providersList: {
    gap: 14,
  },
  emptyContainer: {
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 32,
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },
  emptyIconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: FixNearColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  emptySubtitle: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 19,
  },
  clearFiltersBtn: {
    marginTop: 8,
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  clearFiltersBtnText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '600',
  },
});

