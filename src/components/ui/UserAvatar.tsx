import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ImageStyle,
} from 'react-native';
import { FixNearColors } from '@/constants/theme';

interface UserAvatarProps {
  url?: string | null;
  initials?: string;
  name?: string;
  size?: number;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  showBorder?: boolean;
}

export function UserAvatar({
  url,
  initials,
  name,
  size = 48,
  backgroundColor = FixNearColors.primary,
  style,
  imageStyle,
  showBorder = false,
}: UserAvatarProps) {
  const [imageError, setImageError] = useState(false);

  // Derive initials from name if not provided
  const derivedInitials =
    initials ||
    (name
      ? name
          .split(' ')
          .filter(Boolean)
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : 'U');

  const borderRadius = size / 2;
  const fontSize = Math.max(11, Math.round(size * 0.38));

  const hasValidUrl = url && url.trim().length > 0 && !imageError;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: hasValidUrl ? '#E2E8F0' : backgroundColor,
        },
        showBorder && styles.border,
        style,
      ]}
    >
      {hasValidUrl ? (
        <Image
          source={{ uri: url }}
          style={[
            styles.image,
            { width: size, height: size, borderRadius },
            imageStyle,
          ]}
          onError={() => setImageError(true)}
          resizeMode="cover"
        />
      ) : (
        <Text style={[styles.initials, { fontSize }]}>{derivedInitials}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  border: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
