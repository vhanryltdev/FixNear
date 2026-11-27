import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Calendar,
  Clock,
  MapPin,
  X,
  CheckCircle,
  AlertCircle,
  Star,
} from 'lucide-react-native';
import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { BottomNavigation } from '@/components/bottom-navigation';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

import { MOCK_BOOKINGS, Booking } from '@/constants/mock-bookings';

export type { Booking };
const SOURCE_BOOKINGS: Booking[] = MOCK_BOOKINGS;

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

type StatusKey = 'upcoming' | 'completed' | 'cancelled';

const STATUS_COLORS: Record<StatusKey, { bg: string; text: string; label: string }> = {
  upcoming: { bg: '#EFF6FF', text: '#2563EB', label: 'Upcoming' },
  completed: { bg: '#F0FDF4', text: '#16A34A', label: 'Completed' },
  cancelled: { bg: '#FEF2F2', text: '#DC2626', label: 'Cancelled' },
};

const SUMMARY_COLORS: Record<StatusKey, { bg: string; text: string; count: string }> = {
  upcoming: { bg: '#EFF6FF', text: '#2563EB', count: '#1D4ED8' },
  completed: { bg: '#F0FDF4', text: '#16A34A', count: '#15803D' },
  cancelled: { bg: '#FEF2F2', text: '#DC2626', count: '#B91C1C' },
};

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function BookingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, profile, isConfigured } = useAuth();
  const isProvider = profile?.account_type === 'Service Provider';

  const [bookings, setBookings] = useState<Booking[]>(SOURCE_BOOKINGS);
  const [activeFilter, setActiveFilter] = useState<StatusKey>('upcoming');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewedIds, setReviewedIds] = useState<Record<string, boolean>>({});

  const handleMarkCompleted = async (booking: Booking) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id ? { ...b, status: 'completed' as StatusKey } : b
      )
    );
    if (isConfigured && user?.id && booking.id.length > 10) {
      await supabase
        .from('bookings')
        .update({ status: 'completed' })
        .eq('id', booking.id);
    }
    Alert.alert('Completed', 'Service marked as completed.');
  };

  const handleSubmitReview = async () => {
    if (!reviewTarget) return;
    if (isConfigured && user?.id) {
      const { error } = await supabase.from('reviews').insert([
        {
          booking_id: reviewTarget.id,
          customer_id: user.id,
          provider_id: user.id,
          rating: reviewRating,
          comment: reviewComment.trim() || null,
        },
      ]);
      if (error) {
        console.warn('[FixNear Review] Supabase notice:', error.message);
      }
    }
    setReviewedIds((prev) => ({ ...prev, [reviewTarget.id]: true }));
    setReviewTarget(null);
    setReviewComment('');
    setReviewRating(5);
    Alert.alert('Thank You!', 'Your review has been submitted.');
  };

  // Fetch user bookings from Supabase if authenticated & configured
  useEffect(() => {
    let isMounted = true;

    const fetchSupabaseBookings = async () => {
      if (!isConfigured || !user?.id) return;

      try {
        const { data, error } = await supabase
          .from('bookings')
          .select(`
            id,
            booking_date,
            booking_time,
            status,
            total_price,
            notes,
            services (title)
          `)
          .or(`customer_id.eq.${user.id},provider_id.eq.${user.id}`)
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('[FixNear Bookings] Supabase query notice:', error.message);
          return;
        }

        if (data && data.length > 0 && isMounted) {
          const mapped: Booking[] = data.map((b: any, index: number) => {
            return {
              id: b.id,
              service: b.services?.title || 'Home Repair Service',
              provider: 'FixNear Verified Pro',
              providerInitials: 'FN',
              providerAvatarColor: '#2563EB',
              date: `${b.booking_date}${b.booking_time ? ' at ' + b.booking_time : ''}`,
              location: 'Customer Location',
              reference: `REF-${b.id.slice(0, 8).toUpperCase()}`,
              status: b.status as StatusKey,
              notes: b.notes || undefined,
              categoryIcon: 'Calendar',
            };
          });
          setBookings(mapped);
        }
      } catch (err) {
        console.warn('[FixNear Bookings] Error loading live bookings:', err);
      }
    };

    fetchSupabaseBookings();

    return () => {
      isMounted = false;
    };
  }, [user?.id, isConfigured]);

  const filtered = bookings.filter((b) => b.status === activeFilter);

  const counts: Record<StatusKey, number> = {
    upcoming: bookings.filter((b) => b.status === 'upcoming').length,
    completed: bookings.filter((b) => b.status === 'completed').length,
    cancelled: bookings.filter((b) => b.status === 'cancelled').length,
  };

  const handleCancel = (booking: Booking) => {
    Alert.alert(
      'Cancel Booking?',
      'Are you sure you want to cancel this booking? This action cannot be undone.',
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            // Update local state immediately
            setBookings((prev) =>
              prev.map((b) =>
                b.id === booking.id ? { ...b, status: 'cancelled' as StatusKey } : b
              )
            );

            // If connected to Supabase and booking has UUID format, persist to database
            if (isConfigured && user?.id && booking.id.length > 10) {
              try {
                await supabase
                  .from('bookings')
                  .update({ status: 'cancelled' })
                  .eq('id', booking.id);
              } catch (err) {
                console.warn('[FixNear Bookings] Could not cancel booking in Supabase:', err);
              }
            }
          },
        },
      ]
    );
  };

  const FILTERS: StatusKey[] = ['upcoming', 'completed', 'cancelled'];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>My Bookings</Text>
            <Text style={styles.headerSubtitle}>Track and manage your service requests.</Text>
          </View>
          <View style={styles.headerIcon}>
            <Calendar size={24} color={FixNearColors.primary} />
          </View>
        </View>

        {/* ── Summary cards ── */}
        <View style={styles.summaryRow}>
          {FILTERS.map((status) => {
            const c = SUMMARY_COLORS[status];
            return (
              <Pressable
                key={status}
                style={[styles.summaryCard, { backgroundColor: c.bg }]}
                onPress={() => setActiveFilter(status)}
              >
                <Text style={[styles.summaryCount, { color: c.count }]}>
                  {counts[status]}
                </Text>
                <Text style={[styles.summaryLabel, { color: c.text }]}>
                  {STATUS_COLORS[status].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* ── Filter tabs ── */}
        <View style={styles.filterRow}>
          {FILTERS.map((status) => {
            const isActive = activeFilter === status;
            return (
              <Pressable
                key={status}
                style={[styles.filterTab, isActive && styles.filterTabActive]}
                onPress={() => setActiveFilter(status)}
              >
                <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                  {STATUS_COLORS[status].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* ── Booking cards ── */}
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Calendar size={48} color={FixNearColors.secondaryText} />
            <Text style={styles.emptyTitle}>No {STATUS_COLORS[activeFilter].label.toLowerCase()} bookings</Text>
            <Text style={styles.emptySubtitle}>
              {activeFilter === 'upcoming'
                ? 'Book a service to get started.'
                : activeFilter === 'completed'
                ? 'Your completed bookings will appear here.'
                : 'Cancelled bookings will appear here.'}
            </Text>
          </View>
        ) : (
          filtered.map((booking) => {
            const sc = STATUS_COLORS[booking.status as StatusKey];
            return (
              <View key={booking.id} style={styles.bookingCard}>
                {/* Card header: avatar + service info + badge */}
                <View style={styles.cardHeader}>
                  <View style={[styles.avatar, { backgroundColor: booking.providerAvatarColor }]}>
                    <Text style={styles.avatarText}>{booking.providerInitials}</Text>
                  </View>

                  <View style={styles.cardInfo}>
                    <Text style={styles.serviceName} numberOfLines={1}>
                      {booking.service}
                    </Text>
                    <Text style={styles.providerName} numberOfLines={1}>
                      {booking.provider}
                    </Text>
                  </View>

                  <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: sc.text }]}>{sc.label}</Text>
                  </View>
                </View>

                {/* Meta rows */}
                <View style={styles.metaRow}>
                  <Clock size={14} color={FixNearColors.secondaryText} />
                  <Text style={styles.metaText}>{booking.date}</Text>
                </View>
                <View style={styles.metaRow}>
                  <MapPin size={14} color={FixNearColors.secondaryText} />
                  <Text style={styles.metaText} numberOfLines={1}>{booking.location}</Text>
                </View>

                <Text style={styles.referenceText}>Ref: {booking.reference}</Text>

                {/* Action buttons */}
                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.viewDetailsBtn}
                    onPress={() => setSelectedBooking(booking)}
                  >
                    <Text style={styles.viewDetailsBtnText}>View Details</Text>
                  </Pressable>

                  {booking.status === 'upcoming' && isProvider && (
                    <Pressable
                      style={[styles.viewDetailsBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                      onPress={() => handleMarkCompleted(booking)}
                    >
                      <Text style={[styles.viewDetailsBtnText, { color: '#059669' }]}>
                        Mark Completed
                      </Text>
                    </Pressable>
                  )}

                  {booking.status === 'upcoming' && (
                    <Pressable
                      style={styles.cancelBtn}
                      onPress={() => handleCancel(booking)}
                    >
                      <Text style={styles.cancelBtnText}>Cancel</Text>
                    </Pressable>
                  )}

                  {booking.status === 'completed' && !reviewedIds[booking.id] && (
                    <Pressable
                      style={[styles.viewDetailsBtn, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}
                      onPress={() => setReviewTarget(booking)}
                    >
                      <Text style={[styles.viewDetailsBtnText, { color: '#B45309' }]}>
                        ★ Write Review
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ── Bottom nav ── */}
      <BottomNavigation />

      {/* ── Details modal ── */}
      <Modal
        visible={selectedBooking !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedBooking(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            {selectedBooking && (
              <>
                {/* Modal header */}
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Booking Details</Text>
                  <Pressable
                    style={styles.modalCloseBtn}
                    onPress={() => setSelectedBooking(null)}
                  >
                    <X size={20} color={FixNearColors.darkNavy} />
                  </Pressable>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Provider row */}
                  <View style={styles.modalProviderRow}>
                    <View
                      style={[
                        styles.avatarLarge,
                        { backgroundColor: selectedBooking.providerAvatarColor },
                      ]}
                    >
                      <Text style={styles.avatarLargeText}>
                        {selectedBooking.providerInitials}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalServiceName}>{selectedBooking.service}</Text>
                      <Text style={styles.modalProviderName}>{selectedBooking.provider}</Text>
                    </View>
                    {/* Status icon */}
                    {selectedBooking.status === 'completed' ? (
                      <CheckCircle size={22} color="#16A34A" />
                    ) : selectedBooking.status === 'cancelled' ? (
                      <AlertCircle size={22} color="#DC2626" />
                    ) : null}
                  </View>

                  {/* Detail rows */}
                  <View style={styles.detailList}>
                    <DetailRow label="Reference" value={selectedBooking.reference} />
                    <DetailRow label="Status" value={STATUS_COLORS[selectedBooking.status as StatusKey].label} />
                    <DetailRow label="Date & Time" value={selectedBooking.date} />
                    <DetailRow label="Location" value={selectedBooking.location} />
                    {selectedBooking.notes ? (
                      <DetailRow label="Notes" value={selectedBooking.notes} />
                    ) : null}
                  </View>

                  {/* Cancel from modal (upcoming only) */}
                  {selectedBooking.status === 'upcoming' && (
                    <Pressable
                      style={styles.modalCancelBtn}
                      onPress={() => {
                        setSelectedBooking(null);
                        // Small delay so modal closes first
                        setTimeout(() => handleCancel(selectedBooking), 300);
                      }}
                    >
                      <Text style={styles.modalCancelBtnText}>Cancel Booking</Text>
                    </Pressable>
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
      {/* ── Review modal ── */}
      <Modal
        visible={reviewTarget !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setReviewTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rate {reviewTarget?.provider}</Text>
              <Pressable onPress={() => setReviewTarget(null)} style={styles.modalCloseBtn}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', paddingVertical: 8 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} onPress={() => setReviewRating(star)}>
                  <Star
                    size={32}
                    color={FixNearColors.starYellow}
                    fill={star <= reviewRating ? FixNearColors.starYellow : 'transparent'}
                  />
                </Pressable>
              ))}
            </View>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: FixNearColors.border,
                borderRadius: 12,
                padding: 12,
                minHeight: 80,
                textAlignVertical: 'top',
                color: FixNearColors.darkNavy,
                backgroundColor: FixNearColors.background,
              }}
              multiline
              placeholder="Share your experience with this professional..."
              placeholderTextColor={FixNearColors.secondaryText}
              value={reviewComment}
              onChangeText={setReviewComment}
            />
            <Pressable
              onPress={handleSubmitReview}
              style={{
                backgroundColor: FixNearColors.primary,
                paddingVertical: 13,
                borderRadius: 12,
                alignItems: 'center',
                marginTop: 12,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>
                Submit Review
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Helper component
// ---------------------------------------------------------------------------

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    paddingTop: 16,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerText: { flex: 1, paddingRight: 12 },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Summary cards
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 2,
  },
  summaryCount: {
    fontSize: 22,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
  },

  // Filter tabs
  filterRow: {
    flexDirection: 'row',
    backgroundColor: FixNearColors.border,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  filterTabActive: {
    backgroundColor: FixNearColors.primary,
    shadowColor: FixNearColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },

  // Booking card
  bookingCard: {
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cardInfo: { flex: 1 },
  serviceName: {
    fontSize: 15,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  providerName: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  metaText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    flex: 1,
  },
  referenceText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 6,
    marginBottom: 14,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
  },
  viewDetailsBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
  },
  viewDetailsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#DC2626',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  emptySubtitle: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: FixNearColors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: FixNearColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalProviderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: FixNearColors.background,
    padding: 16,
    borderRadius: 14,
    marginBottom: 20,
  },
  avatarLarge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLargeText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  modalServiceName: {
    fontSize: 16,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  modalProviderName: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  detailList: {
    gap: 1,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    gap: 12,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
    width: 90,
  },
  detailValue: {
    fontSize: 13,
    color: FixNearColors.darkNavy,
    flex: 1,
    textAlign: 'right',
    fontWeight: '500',
  },
  modalCancelBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#DC2626',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalCancelBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
  },
});
