import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { ServiceItem } from '@/types/service';
import { FixNearColors } from '@/constants/theme';
import { SERVICE_IMAGES, ServiceCategoryKey } from '@/constants/service-images';

/**
 * Updated ServiceCard that now displays a background illustration image.
 * If an image is unavailable the card falls back to the original icon badge.
 */
export function ServiceCard({ service, onPress }: { service: ServiceItem; onPress?: () => void }) {
  const imageSource = SERVICE_IMAGES[service.id as ServiceCategoryKey];

  return (
    <Pressable onPress={onPress} style={styles.card} accessibilityRole="button" accessibilityLabel={service.name}>
      {imageSource ? (
        <Image source={imageSource} style={styles.image} />
      ) : (
        <View style={styles.iconContainer}>
          {/* fallback – render the original icon */}
          {(() => { const Icon = service.icon; return <Icon size={36} color={FixNearColors.primary} strokeWidth={2.2} />; })()}
        </View>
      )}
      <Text style={styles.title} numberOfLines={2}>
        {service.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    overflow: 'hidden', // ensure image respects border radius
    alignItems: 'center',
    paddingBottom: 12,
  },
  image: {
    width: '100%',
    height: 120,
    backgroundColor: FixNearColors.background,
  },
  iconContainer: {
    width: 80,
    height: 80,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: FixNearColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
});
