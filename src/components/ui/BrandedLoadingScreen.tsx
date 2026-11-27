import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated, ActivityIndicator } from 'react-native';
import { Wrench } from 'lucide-react-native';
import { FixNearColors } from '@/constants/theme';

export function BrandedLoadingScreen() {
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(0.88));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.logoGroup,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <View style={styles.logoBadge}>
          <Wrench size={36} color={FixNearColors.white} strokeWidth={2.4} />
        </View>
        <Text style={styles.brandName}>FixNear</Text>
        <Text style={styles.tagline}>Find Help. Fix Problems.</Text>
      </Animated.View>

      <View style={styles.loaderRow}>
        <ActivityIndicator size="small" color={FixNearColors.primary} />
        <Text style={styles.loadingText}>Preparing marketplace...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FixNearColors.white,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  logoGroup: {
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: FixNearColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: FixNearColors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 8,
  },
  brandName: {
    fontSize: 30,
    fontWeight: '900',
    color: FixNearColors.darkNavy,
    letterSpacing: -0.6,
    marginTop: 4,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 36,
  },
  loadingText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
});
