import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AlertCircle, RotateCcw, Wrench } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';

const MINIMUM_DISPLAY_TIME = 1700;
const EXIT_DURATION = 360;
const LOADING_MESSAGES = [
  'Getting things ready...',
  'Finding local experts...',
  'Restoring your secure session...',
];

interface BrandedLoadingScreenProps {
  isLoading: boolean;
  error?: string | null;
  onRetry: () => void;
  onBeforeExit?: () => void;
}

/**
 * The web/native in-app layer shown while the root auth state is restored.
 * The outer view stays opaque from its first render so the first homepage
 * frame cannot leak through while the logo animation is starting.
 */
export function BrandedLoadingScreen({
  isLoading,
  error,
  onRetry,
  onBeforeExit,
}: BrandedLoadingScreenProps) {
  const { width } = useWindowDimensions();
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [motionPreferenceReady, setMotionPreferenceReady] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.92)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const startedAt = useRef(Date.now());
  const exitStarted = useRef(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!mounted) return;
        setIsReducedMotion(enabled);
        setMotionPreferenceReady(true);
      })
      .catch(() => {
        if (mounted) setMotionPreferenceReady(true);
      });

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      setIsReducedMotion(enabled);
      setMotionPreferenceReady(true);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isLoading || !motionPreferenceReady) return;

    exitStarted.current = false;
    startedAt.current = Date.now();
    setMessageIndex(0);
    setVisible(true);
    overlayOpacity.setValue(1);

    if (isReducedMotion) {
      logoOpacity.setValue(1);
      logoScale.setValue(1);
      return;
    }

    logoOpacity.setValue(0);
    logoScale.setValue(0.92);
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 8,
        tension: 48,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isLoading, isReducedMotion, motionPreferenceReady, logoOpacity, logoScale, overlayOpacity]);

  useEffect(() => {
    if (!isLoading || error || isReducedMotion || !visible) return;

    const messageTimer = setInterval(() => {
      setMessageIndex((current) => (current + 1) % LOADING_MESSAGES.length);
    }, 720);

    return () => clearInterval(messageTimer);
  }, [error, isLoading, isReducedMotion, visible]);

  useEffect(() => {
    if (isLoading || error || !visible || !motionPreferenceReady || exitStarted.current) return;

    exitStarted.current = true;
    const remaining = Math.max(0, MINIMUM_DISPLAY_TIME - (Date.now() - startedAt.current));
    const exitTimer = setTimeout(() => {
      onBeforeExit?.();

      if (isReducedMotion) {
        setVisible(false);
        return;
      }

      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: EXIT_DURATION,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 0.98,
          duration: EXIT_DURATION,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setVisible(false);
      });
    }, remaining);

    return () => clearTimeout(exitTimer);
  }, [error, isLoading, isReducedMotion, logoScale, motionPreferenceReady, onBeforeExit, overlayOpacity, visible]);

  const handleRetry = useCallback(() => {
    exitStarted.current = false;
    setVisible(true);
    onRetry();
  }, [onRetry]);

  if (!visible) return null;

  const logoSize = Math.min(94, Math.max(76, width * 0.2));
  const haloSize = Math.min(620, Math.max(360, width * 0.9));

  return (
    <Animated.View
      accessible
      accessibilityViewIsModal
      accessibilityLabel="FixNear is starting"
      style={[styles.container, { opacity: overlayOpacity }]}
    >
      <View pointerEvents="none" style={[styles.halo, { width: haloSize, height: haloSize, borderRadius: haloSize / 2 }]} />
      <View pointerEvents="none" style={styles.topGlow} />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <View
          style={[
            styles.logoBadge,
            {
              width: logoSize,
              height: logoSize,
              borderRadius: logoSize * 0.28,
            },
          ]}
        >
          <Wrench size={logoSize * 0.46} color={FixNearColors.white} strokeWidth={2.2} />
        </View>
        <Text style={styles.brandName}>FixNear</Text>
        <Text style={styles.tagline}>Your local experts, closer.</Text>

        {error ? (
          <View style={styles.errorCard} accessibilityRole="alert">
            <AlertCircle size={24} color={FixNearColors.primary} strokeWidth={2.2} />
            <Text style={styles.errorTitle}>We couldn&apos;t finish getting started</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry startup"
              onPress={handleRetry}
              style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
            >
              <RotateCcw size={17} color={FixNearColors.white} strokeWidth={2.4} />
              <Text style={styles.retryButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.loadingBlock} accessibilityLiveRegion="polite">
            <View style={styles.loaderRow}>
              {isReducedMotion ? (
                <View style={styles.staticIndicator} />
              ) : (
                <ActivityIndicator size="small" color={FixNearColors.primary} />
              )}
              <Text style={styles.loadingText}>{LOADING_MESSAGES[messageIndex]}</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={styles.progressFill} />
            </View>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10000,
    elevation: 10000,
    backgroundColor: FixNearColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  halo: {
    position: 'absolute',
    top: '7%',
    backgroundColor: FixNearColors.primaryMuted,
    opacity: 0.72,
  },
  topGlow: {
    position: 'absolute',
    top: -160,
    width: 340,
    height: 260,
    borderRadius: 180,
    backgroundColor: '#DBEAFE',
    opacity: 0.52,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  logoBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: FixNearColors.primary,
    shadowColor: FixNearColors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 22,
    elevation: 8,
  },
  brandName: {
    marginTop: 18,
    color: FixNearColors.darkNavy,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
  },
  tagline: {
    marginTop: 5,
    color: FixNearColors.secondaryText,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  loadingBlock: {
    width: '100%',
    maxWidth: 286,
    marginTop: 44,
    alignItems: 'center',
  },
  loaderRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  staticIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: FixNearColors.primary,
  },
  loadingText: {
    color: FixNearColors.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    marginTop: 16,
    overflow: 'hidden',
    borderRadius: 2,
    backgroundColor: '#DBEAFE',
  },
  progressFill: {
    width: '42%',
    height: '100%',
    borderRadius: 2,
    backgroundColor: FixNearColors.primary,
  },
  errorCard: {
    width: '100%',
    maxWidth: 360,
    marginTop: 34,
    padding: 22,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 20,
    backgroundColor: FixNearColors.white,
    shadowColor: FixNearColors.darkNavy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  errorTitle: {
    color: FixNearColors.darkNavy,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorMessage: {
    color: FixNearColors.secondaryText,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 132,
    minHeight: 46,
    marginTop: 4,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 13,
    backgroundColor: FixNearColors.primary,
  },
  retryButtonPressed: {
    opacity: 0.82,
  },
  retryButtonText: {
    color: FixNearColors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
