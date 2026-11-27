import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Sparkles,
  Camera,
  X,
  CheckCircle,
  ChevronRight,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { COMMON_PROBLEMS, matchProblemToCategory } from '@/lib/search';
import { MOCK_PROVIDERS } from '@/constants/mock-data';
import { ProviderCard } from '@/components/provider-card';
import { pickImageFromDevice } from '@/lib/storage';

export default function ProblemFinderScreen() {
  const insets = useSafeAreaInsets();
  const [description, setDescription] = useState('');
  const [attachedPhoto, setAttachedPhoto] = useState<string | null>(null);

  const matchedRule = useMemo(() => matchProblemToCategory(description), [description]);

  const matchingProviders = useMemo(() => {
    if (!matchedRule) return [];
    const cat = matchedRule.categoryId;
    return MOCK_PROVIDERS.filter((p) => {
      if (cat === 'appliances') return p.category === 'appliances' || p.category === 'appliance' || p.category === 'ac';
      if (cat === 'home') return p.category === 'home' || p.category === 'plumbing' || p.category === 'electrical';
      return p.category === cat;
    });
  }, [matchedRule]);

  const handlePickPhoto = async () => {
    const uri = await pickImageFromDevice();
    if (uri) {
      setAttachedPhoto(uri);
    } else {
      Alert.alert(
        'Photo Picker',
        'Allow media library permissions to attach a problem photo.'
      );
    }
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} color={FixNearColors.darkNavy} strokeWidth={2.4} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Smart Problem Finder</Text>
            <Text style={styles.headerSub}>Describe your issue to match verified specialists</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.centerWrapper}>
          {/* Problem Input Card */}
          <View style={styles.card}>
            <View style={styles.cardTitleRow}>
              <Sparkles size={18} color={FixNearColors.primary} />
              <Text style={styles.cardTitle}>What&apos;s the problem today?</Text>
            </View>

            <TextInput
              style={styles.textArea}
              multiline
              value={description}
              onChangeText={setDescription}
              placeholder="e.g. My split aircon is blowing warm air and leaking water..."
              placeholderTextColor={FixNearColors.secondaryText}
              textAlignVertical="top"
            />

            {/* Optional Photo Attachment */}
            {attachedPhoto ? (
              <View style={styles.photoPreviewBox}>
                <Image source={{ uri: attachedPhoto }} style={styles.photoPreview} />
                <Pressable
                  onPress={() => setAttachedPhoto(null)}
                  style={styles.removePhotoBtn}
                >
                  <X size={16} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={handlePickPhoto}
                style={({ pressed }) => [styles.photoBtn, pressed && styles.pressed]}
              >
                <Camera size={17} color={FixNearColors.primary} />
                <Text style={styles.photoBtnText}>Attach Optional Problem Photo</Text>
              </Pressable>
            )}
          </View>

          {/* Suggested Common Problems */}
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>Quick Select Common Issues</Text>
            <View style={styles.chipsWrap}>
              {COMMON_PROBLEMS.map((prob) => {
                const isSelected =
                  description.trim().toLowerCase() === prob.label.toLowerCase();
                return (
                  <Pressable
                    key={prob.id}
                    onPress={() => setDescription(prob.label)}
                    style={[styles.chip, isSelected && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                      {prob.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Match Output */}
          {matchedRule ? (
            <View style={styles.matchSection}>
              <View style={styles.matchBanner}>
                <CheckCircle size={20} color={FixNearColors.successGreen} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.matchBannerTitle}>
                    Best Match: {matchedRule.categoryTitle}
                  </Text>
                  <Text style={styles.matchBannerSub}>
                    Suggested Service: {matchedRule.suggestedService}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/services/[id]',
                      params: { id: matchedRule.categoryId },
                    })
                  }
                  style={styles.browseCatBtn}
                >
                  <Text style={styles.browseCatText}>See All</Text>
                  <ChevronRight size={14} color={FixNearColors.primary} />
                </Pressable>
              </View>

              <Text style={styles.sectionTitle}>
                Recommended Specialists ({matchingProviders.length})
              </Text>
              <View style={styles.providersList}>
                {matchingProviders.map((pro) => (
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
            </View>
          ) : (
            <View style={styles.hintCard}>
              <Text style={styles.hintTitle}>How it works</Text>
              <Text style={styles.hintText}>
                Type your issue above or tap a quick-select problem chip. FixNear automatically
                matches your issue to the right service category and available verified
                professionals.
              </Text>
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
  header: {
    backgroundColor: FixNearColors.white,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  headerSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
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
    opacity: 0.8,
  },
  card: {
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 12,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  textArea: {
    minHeight: 90,
    backgroundColor: FixNearColors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 12,
    fontSize: 14,
    color: FixNearColors.darkNavy,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: FixNearColors.primaryMuted,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: FixNearColors.primary,
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  photoPreviewBox: {
    position: 'relative',
    width: '100%',
    height: 160,
    borderRadius: 12,
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionBlock: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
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
    paddingVertical: 8,
    borderRadius: 20,
  },
  chipActive: {
    backgroundColor: FixNearColors.primary,
    borderColor: FixNearColors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
  },
  chipTextActive: {
    color: FixNearColors.white,
    fontWeight: '700',
  },
  matchSection: {
    gap: 14,
  },
  matchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  matchBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46',
  },
  matchBannerSub: {
    fontSize: 12,
    color: '#047857',
    marginTop: 2,
  },
  browseCatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: FixNearColors.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  browseCatText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  providersList: {
    gap: 12,
  },
  hintCard: {
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 6,
  },
  hintTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  hintText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    lineHeight: 19,
  },
});
