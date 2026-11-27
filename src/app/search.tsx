import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Search,
  X,
  SlidersHorizontal,
  Clock,
  TrendingUp,
  Star,
  Sparkles,
  AlertCircle,
  Check,
  ShieldCheck,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import {
  COMMON_PROBLEMS,
  POPULAR_SEARCHES,
  SearchFilters,
  SearchResults,
  performMarketplaceSearch,
} from '@/lib/search';
import { ProviderCard } from '@/components/provider-card';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';
import { SERVICE_CATEGORIES } from '@/constants/mock-data';

const DEFAULT_FILTERS: SearchFilters = {
  category: 'all',
  minRating: 0,
  availability: 'all',
  verifiedOnly: false,
  maxHourlyRate: null,
  sortBy: 'relevance',
};

const SUGGESTED_CATEGORIES = [
  { id: 'ac', label: 'Aircon Repair' },
  { id: 'cars', label: 'Cars & Auto' },
  { id: 'motorcycles', label: 'Motorcycles' },
  { id: 'home', label: 'Home & Plumbing' },
  { id: 'appliances', label: 'Appliances' },
  { id: 'computers', label: 'PC & Computers' },
  { id: 'electronics', label: 'Electronics' },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { q, openFilters } = useLocalSearchParams<{ q?: string; openFilters?: string }>();

  const [query, setQuery] = useState(q || '');
  const [debouncedQuery, setDebouncedQuery] = useState(q || '');
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Aircon not cooling',
    'Plumbing leak',
    'Motorcycle tune-up',
  ]);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [showFilterModal, setShowFilterModal] = useState(openFilters === 'true');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    providers: [],
    services: [],
    matchedProblem: null,
    source: 'demo',
    error: null,
  });

  // Debounce typing by 300ms to prevent excessive queries
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const res = await performMarketplaceSearch(debouncedQuery, filters);
      if (!cancelled) {
        setResults(res);
        setIsLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, filters]);

  const addRecentSearch = (term: string) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    setRecentSearches((prev) => [cleaned, ...prev.filter((t) => t.toLowerCase() !== cleaned.toLowerCase())].slice(0, 6));
  };

  const handleSelectChip = (term: string) => {
    setQuery(term);
    setDebouncedQuery(term);
    addRecentSearch(term);
  };

  const hasActiveFilter =
    filters.category !== 'all' ||
    filters.minRating > 0 ||
    filters.availability !== 'all' ||
    filters.verifiedOnly ||
    filters.maxHourlyRate !== null ||
    filters.sortBy !== 'relevance';

  const activeFilterCount = [
    filters.category !== 'all',
    filters.minRating > 0,
    filters.availability !== 'all',
    filters.verifiedOnly,
    filters.maxHourlyRate !== null,
  ].filter(Boolean).length;

  const isBlankQuery = query.trim().length === 0 && !hasActiveFilter;

  return (
    <View style={styles.screen}>
      {/* Sticky Search Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} color={FixNearColors.darkNavy} strokeWidth={2.4} />
          </Pressable>

          <View style={styles.inputBox}>
            <Search size={18} color={FixNearColors.secondaryText} strokeWidth={2.2} />
            <TextInput
              style={styles.input}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => addRecentSearch(query)}
              placeholder="What service do you need?"
              placeholderTextColor={FixNearColors.secondaryText}
              returnKeyType="search"
              autoFocus={!openFilters}
              autoCapitalize="none"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
                <X size={17} color={FixNearColors.secondaryText} />
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={() => setShowFilterModal(true)}
            style={({ pressed }) => [
              styles.filterIconBtn,
              activeFilterCount > 0 && styles.filterIconBtnActive,
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Open filters"
          >
            <SlidersHorizontal
              size={18}
              color={activeFilterCount > 0 ? FixNearColors.white : FixNearColors.primary}
              strokeWidth={2.4}
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadgeCount}>
                <Text style={styles.filterBadgeCountText}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Quick Sort Bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortScroll}
        >
          {(
            [
              { key: 'relevance', label: 'Relevance' },
              { key: 'highest_rated', label: 'Highest Rated' },
              { key: 'lowest_price', label: 'Lowest Price' },
            ] as const
          ).map((opt) => {
            const active = filters.sortBy === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setFilters((f) => ({ ...f, sortBy: opt.key }))}
                style={[styles.sortPill, active && styles.sortPillActive]}
              >
                <Text style={[styles.sortPillText, active && styles.sortPillTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
          {hasActiveFilter && (
            <Pressable
              onPress={() => setFilters(DEFAULT_FILTERS)}
              style={styles.resetFilterPill}
            >
              <Text style={styles.resetFilterText}>Reset Filters</Text>
            </Pressable>
          )}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.centerWrapper}>
          {/* Database Error Notice (if any) */}
          {results.error && (
            <View style={styles.errorBanner}>
              <AlertCircle size={16} color="#B45309" />
              <Text style={styles.errorBannerText}>
                Live database notice: {results.error}. Showing available local directory.
              </Text>
            </View>
          )}

          {/* Smart Problem Match Banner when query matches a known problem */}
          {results.matchedProblem && (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/services/[id]',
                  params: { id: results.matchedProblem!.categoryId },
                })
              }
              style={({ pressed }) => [styles.problemMatchCard, pressed && styles.pressed]}
            >
              <View style={styles.problemMatchIcon}>
                <Sparkles size={18} color={FixNearColors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.problemMatchTitle}>
                  Matched Category: {results.matchedProblem.categoryTitle}
                </Text>
                <Text style={styles.problemMatchSub}>
                  Recommended: {results.matchedProblem.suggestedService}
                </Text>
              </View>
              <Text style={styles.problemMatchCta}>Browse</Text>
            </Pressable>
          )}

          {/* Discovery State (when query is empty and no filters set) */}
          {isBlankQuery && (
            <View style={styles.discoveryCol}>
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <View style={styles.sectionBlock}>
                  <View style={styles.sectionHeader}>
                    <Clock size={15} color={FixNearColors.secondaryText} />
                    <Text style={styles.sectionTitle}>Recent Searches</Text>
                  </View>
                  <View style={styles.chipsWrap}>
                    {recentSearches.map((term) => (
                      <Pressable
                        key={term}
                        onPress={() => handleSelectChip(term)}
                        style={styles.chip}
                      >
                        <Text style={styles.chipText}>{term}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}

              {/* Popular Searches */}
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <TrendingUp size={15} color={FixNearColors.primary} />
                  <Text style={styles.sectionTitle}>Popular Services</Text>
                </View>
                <View style={styles.chipsWrap}>
                  {POPULAR_SEARCHES.map((term) => (
                    <Pressable
                      key={term}
                      onPress={() => handleSelectChip(term)}
                      style={[styles.chip, styles.popularChip]}
                    >
                      <Text style={styles.popularChipText}>{term}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Common Problems */}
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Sparkles size={15} color="#D97706" />
                  <Text style={styles.sectionTitle}>Common Problems</Text>
                </View>
                <View style={styles.chipsWrap}>
                  {COMMON_PROBLEMS.map((prob) => (
                    <Pressable
                      key={prob.id}
                      onPress={() => handleSelectChip(prob.label)}
                      style={styles.chip}
                    >
                      <Text style={styles.chipText}>{prob.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Suggested Categories */}
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionTitle}>Suggested Categories</Text>
                <View style={styles.chipsWrap}>
                  {SUGGESTED_CATEGORIES.map((cat) => (
                    <Pressable
                      key={cat.id}
                      onPress={() =>
                        router.push({ pathname: '/services/[id]', params: { id: cat.id } })
                      }
                      style={styles.categoryChip}
                    >
                      <Text style={styles.categoryChipText}>{cat.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* Loading State */}
          {isLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={FixNearColors.primary} />
              <Text style={styles.loadingText}>Searching FixNear marketplace...</Text>
            </View>
          ) : (
            <>
              {/* Matching Services */}
              {results.services.length > 0 && (
                <View style={styles.resultsSection}>
                  <Text style={styles.resultsHeading}>
                    Matching Services ({results.services.length})
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.servicesRow}
                  >
                    {results.services.map((srv) => (
                      <Pressable
                        key={srv.id}
                        onPress={() =>
                          router.push({
                            pathname: '/providers/[id]',
                            params: { id: srv.providerId },
                          })
                        }
                        style={({ pressed }) => [styles.serviceCard, pressed && styles.pressed]}
                      >
                        <ImageWithFallback
                          source={{ uri: srv.imageUrl }}
                          style={styles.serviceImg}
                          containerStyle={styles.serviceImgBox}
                        />
                        <View style={styles.serviceBody}>
                          <Text style={styles.serviceName} numberOfLines={2}>
                            {srv.name}
                          </Text>
                          <View style={styles.serviceProRow}>
                            <UserAvatar
                              url={srv.providerAvatarUrl}
                              initials={srv.providerInitials}
                              name={srv.providerName}
                              size={22}
                            />
                            <Text style={styles.serviceProName} numberOfLines={1}>
                              {srv.providerName}
                            </Text>
                          </View>
                          <View style={styles.serviceBottom}>
                            <Text style={styles.servicePrice}>{srv.startingPrice}</Text>
                            <View style={styles.ratingMini}>
                              <Star
                                size={12}
                                color={FixNearColors.starYellow}
                                fill={FixNearColors.starYellow}
                              />
                              <Text style={styles.ratingMiniText}>{srv.rating.toFixed(1)}</Text>
                            </View>
                          </View>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Matching Professionals */}
              <View style={styles.resultsSection}>
                <View style={styles.resultsHeaderRow}>
                  <Text style={styles.resultsHeading}>
                    Professionals ({results.providers.length})
                  </Text>
                  <Text style={styles.sourceTag}>
                    {results.source === 'supabase' ? 'Live Database' : 'Verified Directory'}
                  </Text>
                </View>

                {results.providers.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Search size={36} color={FixNearColors.secondaryText} strokeWidth={1.6} />
                    <Text style={styles.emptyTitle}>No matching professionals found</Text>
                    <Text style={styles.emptySub}>
                      Try a broader keyword, clear filters, or use the Problem Finder.
                    </Text>
                    <Pressable
                      onPress={() => router.push('/problem-finder')}
                      style={styles.emptyCtaBtn}
                    >
                      <Sparkles size={15} color={FixNearColors.white} />
                      <Text style={styles.emptyCtaText}>Open Problem Finder</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.providersList}>
                    {results.providers.map((pro) => (
                      <ProviderCard
                        key={pro.id}
                        provider={pro}
                        onViewProfile={(p) =>
                          router.push({
                            pathname: '/providers/[id]',
                            params: { id: p.id },
                          })
                        }
                      />
                    ))}
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Filters Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Search</Text>
              <Pressable onPress={() => setShowFilterModal(false)}>
                <X size={22} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Category</Text>
                <View style={styles.chipsWrap}>
                  {[{ id: 'all', title: 'All' }, ...Object.values(SERVICE_CATEGORIES)].map((cat) => {
                    const active = filters.category === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => setFilters((f) => ({ ...f, category: cat.id }))}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {cat.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Minimum Rating</Text>
                <View style={styles.chipsWrap}>
                  {[
                    { val: 0, label: 'Any' },
                    { val: 4.5, label: '4.5+ ★' },
                    { val: 4.8, label: '4.8+ ★' },
                    { val: 4.9, label: '4.9+ ★' },
                  ].map((r) => {
                    const active = filters.minRating === r.val;
                    return (
                      <Pressable
                        key={r.val}
                        onPress={() => setFilters((f) => ({ ...f, minRating: r.val }))}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {r.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Availability</Text>
                <View style={styles.chipsWrap}>
                  {(['all', 'Available Now', 'Available Today'] as const).map((avail) => {
                    const active = filters.availability === avail;
                    return (
                      <Pressable
                        key={avail}
                        onPress={() => setFilters((f) => ({ ...f, availability: avail }))}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {avail === 'all' ? 'Any Time' : avail}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Max Hourly Rate</Text>
                <View style={styles.chipsWrap}>
                  {[
                    { val: null, label: 'Any Price' },
                    { val: 50, label: 'Up to $50/hr' },
                    { val: 70, label: 'Up to $70/hr' },
                    { val: 90, label: 'Up to $90/hr' },
                  ].map((p) => {
                    const active = filters.maxHourlyRate === p.val;
                    return (
                      <Pressable
                        key={String(p.val)}
                        onPress={() => setFilters((f) => ({ ...f, maxHourlyRate: p.val }))}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                      >
                        <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                          {p.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                onPress={() => setFilters((f) => ({ ...f, verifiedOnly: !f.verifiedOnly }))}
                style={styles.verifiedToggleRow}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} color={FixNearColors.primary} />
                  <Text style={styles.verifiedToggleText}>Verified Professionals Only</Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    filters.verifiedOnly && styles.checkboxActive,
                  ]}
                >
                  {filters.verifiedOnly && <Check size={14} color={FixNearColors.white} strokeWidth={3} />}
                </View>
              </Pressable>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setFilters(DEFAULT_FILTERS)}
                style={styles.modalResetBtn}
              >
                <Text style={styles.modalResetText}>Reset</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowFilterModal(false)}
                style={styles.modalApplyBtn}
              >
                <Text style={styles.modalApplyText}>Show {results.providers.length} Results</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 10,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FixNearColors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: FixNearColors.darkNavy,
    padding: 0,
  },
  filterIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: FixNearColors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterIconBtnActive: {
    backgroundColor: FixNearColors.primary,
  },
  filterBadgeCount: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    width: 17,
    height: 17,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  sortScroll: {
    gap: 8,
    paddingVertical: 2,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  sortPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  sortPillActive: {
    backgroundColor: FixNearColors.primaryMuted,
    borderColor: FixNearColors.primary,
  },
  sortPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  sortPillTextActive: {
    color: FixNearColors.primary,
    fontWeight: '700',
  },
  resetFilterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FEF2F2',
  },
  resetFilterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  scroll: {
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
    gap: 20,
  },
  pressed: {
    opacity: 0.75,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
  },
  problemMatchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: FixNearColors.primaryMuted,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  problemMatchIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: FixNearColors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  problemMatchTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  problemMatchSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  problemMatchCta: {
    fontSize: 12,
    fontWeight: '800',
    color: FixNearColors.primary,
  },
  discoveryCol: {
    gap: 18,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
  },
  popularChip: {
    backgroundColor: FixNearColors.primaryMuted,
    borderColor: '#BFDBFE',
  },
  popularChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  categoryChip: {
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
  },
  resultsSection: {
    gap: 12,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultsHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  sourceTag: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.primary,
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  servicesRow: {
    gap: 12,
  },
  serviceCard: {
    width: 210,
    backgroundColor: FixNearColors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    overflow: 'hidden',
  },
  serviceImgBox: {
    width: '100%',
    height: 100,
  },
  serviceImg: {
    width: '100%',
    height: '100%',
  },
  serviceBody: {
    padding: 10,
    gap: 6,
  },
  serviceName: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    height: 36,
  },
  serviceProRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  serviceProName: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    flex: 1,
  },
  serviceBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  servicePrice: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.primary,
  },
  ratingMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingMiniText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  providersList: {
    gap: 12,
  },
  emptyBox: {
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  emptySub: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 6,
  },
  emptyCtaText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: FixNearColors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 16,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    ...Platform.select({
      web: { boxShadow: '0 -8px 30px rgba(0,0,0,0.15)' },
      default: { elevation: 10 },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  filterGroup: {
    gap: 8,
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    backgroundColor: FixNearColors.background,
  },
  filterPillActive: {
    backgroundColor: FixNearColors.primaryMuted,
    borderColor: FixNearColors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
  },
  filterPillTextActive: {
    color: FixNearColors.primary,
    fontWeight: '700',
  },
  verifiedToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
  },
  verifiedToggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: FixNearColors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: FixNearColors.primary,
    borderColor: FixNearColors.primary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalResetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  modalResetText: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  modalApplyBtn: {
    flex: 1,
    backgroundColor: FixNearColors.primary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalApplyText: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.white,
  },
});
