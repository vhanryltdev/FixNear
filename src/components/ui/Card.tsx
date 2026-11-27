import React from 'react';
import { View, StyleSheet, Pressable, ViewStyle } from 'react-native';
import { FixNearColors, Spacing } from '@/constants/theme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
}

export const Card: React.FC<CardProps> = ({ children, onPress, style }) => {
  const Container = onPress ? Pressable : View;
  return (
    <Container
      onPress={onPress}
      style={[styles.container, style]}
      android_ripple={{ color: FixNearColors.primaryMuted }}
    >
      {children}
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: FixNearColors.cardBackground,
    borderRadius: Spacing.four,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    padding: Spacing.three,
  },
});
