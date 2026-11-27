import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { Wrench, Bell, MapPin, ChevronDown, Heart, X, Check } from 'lucide-react-native';
import { router, RelativePathString } from 'expo-router';

import { FixNearColors } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { UserAvatar } from '@/components/ui/UserAvatar';

interface HomeHeaderProps {
  onNotificationPress?: () => void;
  selectedLocation?: string;
  onLocationChange?: (location: string) => void;
}

const PRESET_LOCATIONS = [
  'Downtown, Metro',
  'West End, District 4',
  'North Hills, Sector 7',
  'Riverside Boulevard',
  'South Bay Marina',
  'Eastside Tech Hub',
];

export function HomeHeader({
  onNotificationPress,
  selectedLocation: externalLocation,
  onLocationChange,
}: HomeHeaderProps) {
  const { profile } = useAuth();
  const [location, setLocation] = useState(externalLocation || 'Downtown, Metro');
  const [modalVisible, setModalVisible] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [unreadNotifications] = useState(2);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  const handleSelectLocation = (loc: string) => {
    setLocation(loc);
    onLocationChange?.(loc);
    setModalVisible(false);
  };

  const handleCustomSubmit = () => {
    if (customInput.trim()) {
      handleSelectLocation(customInput.trim());
      setCustomInput('');
    }
  };

  const handleNotificationsClick = () => {
    if (onNotificationPress) {
      onNotificationPress();
    } else {
      router.push('/notifications' as RelativePathString);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Row: Brand & Actions */}
      <View style={styles.topRow}>
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge}>
            <Wrench size={20} color={FixNearColors.white} strokeWidth={2.4} />
          </View>
          <View>
            <Text style={styles.brandTitle}>
              {profile?.first_name ? `Hi, ${profile.first_name}!` : 'FixNear'}
            </Text>
            <Text style={styles.brandTagline}>Find Help. Fix Problems.</Text>
          </View>
        </View>

        {/* Right Icon Actions: Favorites, Notifications & Profile Avatar */}
        <View style={styles.actionsContainer}>
          <Pressable
            accessibilityLabel="Saved services and favorites"
            accessibilityRole="button"
            onPress={() => router.push('/profile')}
            style={({ pressed }) => [styles.actionButton, pressed && styles.buttonPressed]}>
            <Heart size={19} color={FixNearColors.darkNavy} strokeWidth={2} />
          </Pressable>

          <Pressable
            accessibilityLabel="Notifications"
            accessibilityRole="button"
            onPress={handleNotificationsClick}
            style={({ pressed }) => [styles.actionButton, pressed && styles.buttonPressed]}>
            <Bell size={19} color={FixNearColors.darkNavy} strokeWidth={2} />
            {unreadNotifications > 0 && <View style={styles.unreadBadge} />}
          </Pressable>

          <Pressable
            accessibilityLabel="Open profile"
            accessibilityRole="button"
            onPress={() => router.push('/profile')}
            style={({ pressed }) => [pressed && styles.buttonPressed]}>
            <UserAvatar
              url={profile?.avatar_url}
              name={profile ? `${profile.first_name} ${profile.last_name}` : undefined}
              initials={profile ? `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`.toUpperCase() : 'FN'}
              size={38}
              backgroundColor={FixNearColors.primary}
            />
          </Pressable>
        </View>
      </View>

      {/* Location Bar with Change Location Trigger */}
      <Pressable
        onPress={() => setModalVisible(true)}
        style={({ pressed }) => [styles.locationBar, pressed && styles.locationBarPressed]}>
        <View style={styles.locationContent}>
          <View style={styles.pinIconCircle}>
            <MapPin size={14} color={FixNearColors.primary} strokeWidth={2.4} />
          </View>
          <View style={styles.locationTextCol}>
            <Text style={styles.locationLabel}>Service Location</Text>
            <Text style={styles.locationValue} numberOfLines={1}>
              {location}
            </Text>
          </View>
        </View>
        <View style={styles.changeBadge}>
          <Text style={styles.changeBadgeText}>Change</Text>
          <ChevronDown size={14} color={FixNearColors.primary} strokeWidth={2.4} />
        </View>
      </Pressable>

      {/* Change Location Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Choose Service Location</Text>
                <Text style={styles.modalSubtitle}>
                  Connect with trusted professionals nearby
                </Text>
              </View>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={styles.closeBtn}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            {/* Custom Location Input */}
            <View style={styles.customInputRow}>
              <TextInput
                style={styles.customInput}
                placeholder="Enter street, city, or district..."
                placeholderTextColor={FixNearColors.secondaryText}
                value={customInput}
                onChangeText={setCustomInput}
                onSubmitEditing={handleCustomSubmit}
              />
              <Pressable
                style={[
                  styles.customApplyBtn,
                  !customInput.trim() && styles.customApplyBtnDisabled,
                ]}
                disabled={!customInput.trim()}
                onPress={handleCustomSubmit}>
                <Text style={styles.customApplyText}>Set</Text>
              </Pressable>
            </View>

            <Text style={styles.suggestedLabel}>Popular Areas</Text>
            <ScrollView style={{ maxHeight: 240 }} showsVerticalScrollIndicator={false}>
              {PRESET_LOCATIONS.map((loc) => {
                const isSelected = loc === location;
                return (
                  <Pressable
                    key={loc}
                    onPress={() => handleSelectLocation(loc)}
                    style={[
                      styles.locationOption,
                      isSelected && styles.locationOptionSelected,
                    ]}>
                    <MapPin
                      size={16}
                      color={isSelected ? FixNearColors.primary : FixNearColors.secondaryText}
                    />
                    <Text
                      style={[
                        styles.locationOptionText,
                        isSelected && styles.locationOptionTextSelected,
                      ]}>
                      {loc}
                    </Text>
                    {isSelected && (
                      <Check size={16} color={FixNearColors.primary} strokeWidth={2.4} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal
        visible={showNotificationsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNotificationsModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Notifications</Text>
                <Text style={styles.modalSubtitle}>Recent updates on your service requests</Text>
              </View>
              <Pressable
                onPress={() => setShowNotificationsModal(false)}
                style={styles.closeBtn}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <View style={styles.notificationItem}>
              <View style={[styles.notifDot, { backgroundColor: FixNearColors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.notifTitle}>Booking Accepted</Text>
                <Text style={styles.notifBody}>
                  Marcus Vance confirmed your Aircon Repair booking for tomorrow at 10:00 AM.
                </Text>
                <Text style={styles.notifTime}>25m ago</Text>
              </View>
            </View>

            <View style={styles.notificationItem}>
              <View style={[styles.notifDot, { backgroundColor: FixNearColors.successGreen }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.notifTitle}>Special Discount Available</Text>
                <Text style={styles.notifBody}>
                  Get 15% off motorcycle maintenance with verified technicians this week.
                </Text>
                <Text style={styles.notifTime}>3h ago</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: FixNearColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: FixNearColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    letterSpacing: -0.5,
  },
  brandTagline: {
    fontSize: 11,
    fontWeight: '500',
    color: FixNearColors.secondaryText,
    marginTop: -2,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  buttonPressed: {
    opacity: 0.7,
    backgroundColor: FixNearColors.background,
  },
  unreadBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  // Location Bar
  locationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: FixNearColors.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  locationBarPressed: {
    backgroundColor: '#F1F5F9',
  },
  locationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pinIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: FixNearColors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationTextCol: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  locationValue: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  changeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    padding: 20,
    gap: 16,
    ...Platform.select({
      web: { boxShadow: '0 8px 30px rgba(0,0,0,0.15)' },
      default: { elevation: 6 },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  modalSubtitle: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  customInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  customInput: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: FixNearColors.darkNavy,
    backgroundColor: FixNearColors.background,
  },
  customApplyBtn: {
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  customApplyBtnDisabled: {
    opacity: 0.5,
  },
  customApplyText: {
    color: FixNearColors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  suggestedLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  locationOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  locationOptionSelected: {
    backgroundColor: FixNearColors.primaryMuted,
  },
  locationOptionText: {
    fontSize: 14,
    color: FixNearColors.darkNavy,
    flex: 1,
  },
  locationOptionTextSelected: {
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  notificationItem: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  notifDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  notifBody: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    lineHeight: 18,
    marginTop: 2,
  },
  notifTime: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
});
