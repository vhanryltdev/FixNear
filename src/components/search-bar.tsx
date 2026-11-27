import React from 'react';
import { View, TextInput, StyleSheet, Pressable } from 'react-native';
import { Search, SlidersHorizontal } from 'lucide-react-native';
import { router } from 'expo-router';

import { FixNearColors } from '@/constants/theme';

interface SearchBarProps {
  value?: string;
  onChangeText?: (text: string) => void;
  onSubmitEditing?: () => void;
  onFilterPress?: () => void;
  onFocus?: () => void;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChangeText,
  onSubmitEditing,
  onFilterPress,
  onFocus,
  placeholder = 'What service do you need?',
}: SearchBarProps) {
  const handleFilterClick = () => {
    if (onFilterPress) {
      onFilterPress();
    } else {
      router.push('/search');
    }
  };

  return (
    <View style={styles.container}>
      <Search size={20} color={FixNearColors.secondaryText} strokeWidth={2.2} style={styles.icon} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        onFocus={onFocus}
        placeholder={placeholder}
        placeholderTextColor={FixNearColors.secondaryText}
        style={styles.input}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Pressable
        onPress={handleFilterClick}
        style={({ pressed }) => [styles.filterBtn, pressed && styles.filterBtnPressed]}
        accessibilityLabel="Filter search results"
        accessibilityRole="button">
        <SlidersHorizontal size={17} color={FixNearColors.primary} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: FixNearColors.darkNavy,
    padding: 0,
    fontWeight: '500',
  },
  filterBtn: {
    backgroundColor: FixNearColors.primaryMuted,
    width: 34,
    height: 34,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  filterBtnPressed: {
    backgroundColor: '#DBEAFE',
  },
});
