import React, { useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  ActivityIndicator,
  ImageSourcePropType,
  ImageStyle,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { FixNearColors } from '@/constants/theme';
import { FALLBACK_IMAGE } from '@/constants/service-images';

interface ImageWithFallbackProps {
  source: ImageSourcePropType | { uri: string };
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
  fallbackSource?: ImageSourcePropType;
  showLoading?: boolean;
}

export function ImageWithFallback({
  source,
  style,
  containerStyle,
  resizeMode = 'cover',
  fallbackSource = { uri: FALLBACK_IMAGE },
  showLoading = true,
}: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  return (
    <View style={[styles.container, containerStyle]}>
      <Image
        source={hasError ? fallbackSource : source}
        style={[styles.image, style]}
        resizeMode={resizeMode}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
        onError={() => {
          setHasError(true);
          setIsLoading(false);
        }}
      />
      {isLoading && showLoading && (
        <View style={[StyleSheet.absoluteFill, styles.loadingOverlay]}>
          <ActivityIndicator size="small" color={FixNearColors.primary} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    backgroundColor: 'rgba(241, 245, 249, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
