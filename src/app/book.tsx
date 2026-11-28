import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Image,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Star,
  ShieldCheck,
  Clock,
  Camera,
  X,
  CheckCircle,
  MessageSquare,
  Calendar,
  MapPin,
  Phone,
  AlertCircle,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { RECOMMENDED_SERVICES, SERVICE_PHOTOS } from '@/constants/service-images';
import { MOCK_PROVIDERS } from '@/constants/mock-data';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { bookingDateForOption } from '@/lib/booking-schedule';
import { areaLabel } from '@/lib/service-area';
import { pickImageFromDevice, uploadImageToSupabase } from '@/lib/storage';

type BookingStep = 1 | 2 | 3 | 4;

const DATE_OPTIONS = ['Today', 'Tomorrow', 'In 2 Days', 'This Weekend'];
const TIME_OPTIONS = ['09:00 AM', '11:00 AM', '02:00 PM', '04:30 PM'];

export default function BookServiceScreen() {
  const insets = useSafeAreaInsets();
  const { user, profile, isConfigured } = useAuth();
  const { preferences, open: openLocation } = usePreferredLocation();
  const params = useLocalSearchParams<{
    serviceId?: string;
    serviceName?: string;
    category?: string;
    price?: string;
    imageUrl?: string;
    providerId?: string;
    providerName?: string;
    providerAvatarUrl?: string;
    rating?: string;
    reviewCount?: string;
    duration?: string;
  }>();

  const fallbackService = RECOMMENDED_SERVICES[0];
  const matchedProvider = MOCK_PROVIDERS.find((p) => p.id === params.providerId);

  const serviceTitle = params.serviceName || fallbackService.name;
  const serviceCategory = params.category || fallbackService.category;
  const servicePrice = params.price || fallbackService.startingPrice;
  const serviceImage = params.imageUrl || fallbackService.imageUrl || SERVICE_PHOTOS.acRepair;
  const serviceRating = Number(params.rating || fallbackService.rating);
  const serviceReviews = Number(params.reviewCount || fallbackService.reviewCount);
  const serviceDuration = params.duration || fallbackService.duration;

  const providerId = params.providerId || matchedProvider?.id || fallbackService.providerId;
  const providerName = params.providerName || matchedProvider?.name || fallbackService.providerName;
  const providerAvatarUrl =
    params.providerAvatarUrl || matchedProvider?.avatarUrl || fallbackService.providerAvatarUrl;

  const [step, setStep] = useState<BookingStep>(1);
  const [problemDescription, setProblemDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState('Tomorrow');
  const [preferredTime, setPreferredTime] = useState('11:00 AM');
  const [serviceLocation, setServiceLocation] = useState('');
  const [serviceMode, setServiceMode] = useState<'home' | 'shop'>('home');
  const [contactPhone, setContactPhone] = useState(profile?.phone || '');
  const [instructions, setInstructions] = useState('');
  const [attachmentUri, setAttachmentUri] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);

  const [confirmScale] = useState(() => new Animated.Value(0.6));
  useEffect(() => {
    if (step === 4) {
      Animated.spring(confirmScale, {
        toValue: 1,
        friction: 5,
        tension: 60,
        useNativeDriver: true,
      }).start();
    }
  }, [step, confirmScale]);

  const handlePickPhoto = async () => {
    const uri = await pickImageFromDevice();
    if (uri) {
      setAttachmentUri(uri);
    } else {
      Alert.alert('Permission Needed', 'Please allow media library access to attach photos.');
    }
  };

  const handleProceedToSummary = () => {
    if (!problemDescription.trim()) {
      Alert.alert('Problem Description Required', 'Please describe what needs fixing.');
      return;
    }
    if (!serviceLocation.trim()) {
      Alert.alert('Location Required', 'Please enter your service address.');
      return;
    }
    setStep(3);
  };

  const handleConfirmBooking = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (!isConfigured || !user?.id) throw new Error('Sign in before requesting a booking.');
      if (!preferences.selected) throw new Error('Confirm your preferred service area before booking.');
      if (!params.serviceId) throw new Error('Choose an available service from the professional profile.');
      const { data: liveService, error: serviceError } = await supabase.from('services')
        .select('id,price,availability_status').eq('id',params.serviceId).eq('provider_id',providerId).single();
      if (serviceError || !liveService || liveService.availability_status !== 'available') throw new Error('This service is no longer available. Refresh the professional profile.');
      let uploadedAttachmentUrl: string | null = null;
      if (attachmentUri) {
        const upRes = await uploadImageToSupabase(attachmentUri, 'portfolio', 'booking');
        if (upRes.url) {
          uploadedAttachmentUrl = upRes.url;
        }
      }

      const numericPrice = Number(liveService.price);
      let generatedId: string | null = null;

      if (isConfigured && user?.id) {
        const { data, error } = await supabase
          .from('bookings')
          .insert([
            {
              customer_id: user.id,
              provider_id: providerId,
              service_id: params.serviceId,
              service_area: preferences.selected,
              service_mode: serviceMode,
              booking_date: bookingDateForOption(preferredDate),
              booking_time: preferredTime,
              service_location: serviceLocation.trim(),
              problem_description: problemDescription.trim(),
              problem_photos: uploadedAttachmentUrl ? [uploadedAttachmentUrl] : null,
              status: 'pending',
              total_price: numericPrice,
              notes: `${serviceTitle}${instructions.trim() ? ` — ${instructions.trim()}` : ''}`,
            },
          ])
          .select('id')
          .single();

        if (error) {
          throw new Error(error.message);
        } else if (data?.id) {
          generatedId = data.id;
          // Notify provider when providerId is a real user UUID
          if (providerId.length > 10) {
            await supabase.from('notifications').insert([
              {
                user_id: providerId,
                title: 'New Service Request',
                body: `${profile?.first_name || 'A customer'} requested ${serviceTitle} for ${preferredDate} at ${preferredTime}.`,
                type: 'booking',
              },
            ]);
          }
        } else { throw new Error('The booking was not saved. Please retry.'); }
      }

      if (!generatedId) throw new Error('The booking was not saved. Please retry.');
      setCreatedBookingId(generatedId);
      setStep(4);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerInner}>
          {step < 4 ? (
            <Pressable
              onPress={() =>
                step > 1
                  ? setStep((s) => (s - 1) as BookingStep)
                  : router.canGoBack()
                  ? router.back()
                  : router.replace('/')
              }
              style={styles.backBtn}
              accessibilityLabel="Back"
            >
              <ArrowLeft size={21} color={FixNearColors.darkNavy} strokeWidth={2.4} />
            </Pressable>
          ) : (
            <View style={{ width: 38 }} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              {step === 1
                ? 'Service Details'
                : step === 2
                ? 'Booking Information'
                : step === 3
                ? 'Booking Summary'
                : 'Booking Confirmed'}
            </Text>
            <Text style={styles.headerSub}>Step {step} of 4</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.centerWrapper}>
          {/* SCREEN 1 — SERVICE DETAILS */}
          {step === 1 && (
            <View style={styles.sectionCol}>
              <ImageWithFallback
                source={{ uri: serviceImage }}
                style={styles.heroImg}
                containerStyle={styles.heroImgBox}
              />

              <View style={styles.card}>
                <Text style={styles.categoryBadge}>{serviceCategory.toUpperCase()}</Text>
                <Text style={styles.serviceTitle}>{serviceTitle}</Text>
                <View style={styles.metaRow}>
                  <Star size={16} color={FixNearColors.starYellow} fill={FixNearColors.starYellow} />
                  <Text style={styles.ratingText}>{serviceRating.toFixed(1)}</Text>
                  <Text style={styles.reviewCount}>({serviceReviews} reviews)</Text>
                  <Text style={styles.dot}>•</Text>
                  <Clock size={14} color={FixNearColors.secondaryText} />
                  <Text style={styles.durationText}>{serviceDuration}</Text>
                </View>

                <Text style={styles.priceBig}>{servicePrice}</Text>
                <Text style={styles.descText}>
                  Professional inspection, diagnostics, and service execution with transparent
                  upfront pricing before work begins.
                </Text>
              </View>

              {/* Provider Card */}
              <View style={styles.card}>
                <Text style={styles.cardHeading}>Assigned Specialist</Text>
                <View style={styles.providerRow}>
                  <UserAvatar
                    url={providerAvatarUrl}
                    name={providerName}
                    size={50}
                    backgroundColor={FixNearColors.primary}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.providerName}>{providerName}</Text>
                      <ShieldCheck size={15} color={FixNearColors.primary} />
                    </View>
                    <Text style={styles.providerSub}>Verified FixNear Professional</Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/providers/[id]', params: { id: providerId } })
                    }
                    style={styles.viewProfileLink}
                  >
                    <Text style={styles.viewProfileLinkText}>Profile</Text>
                  </Pressable>
                </View>
              </View>

              <Pressable onPress={() => setStep(2)} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Continue to Booking Info</Text>
              </Pressable>
            </View>
          )}

          {/* SCREEN 2 — BOOKING INFORMATION */}
          {step === 2 && (
            <View style={styles.sectionCol}>
              <View style={styles.card}>
                <Text style={styles.inputLabel}>Describe Your Problem *</Text>
                <TextInput
                  style={[styles.inputField, { minHeight: 86, textAlignVertical: 'top' }]}
                  multiline
                  value={problemDescription}
                  onChangeText={setProblemDescription}
                  placeholder="Describe symptoms, model/unit, or urgent issues..."
                  placeholderTextColor={FixNearColors.secondaryText}
                />

                <Text style={styles.inputLabel}>Preferred Date</Text>
                <View style={styles.chipsWrap}>
                  {DATE_OPTIONS.map((d) => (
                    <Pressable
                      key={d}
                      onPress={() => setPreferredDate(d)}
                      style={[styles.chip, preferredDate === d && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, preferredDate === d && styles.chipTextActive]}>
                        {d}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.inputLabel}>Preferred Time</Text>
                <View style={styles.chipsWrap}>
                  {TIME_OPTIONS.map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setPreferredTime(t)}
                      style={[styles.chip, preferredTime === t && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, preferredTime === t && styles.chipTextActive]}>
                        {t}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.inputLabel}>Service Area</Text>
                <Pressable style={styles.iconInput} onPress={() => openLocation()} accessibilityRole="button">
                  <MapPin size={16} color={FixNearColors.primary} /><Text style={styles.iconInputInner}>{areaLabel(preferences.selected)}</Text>
                </Pressable>
                <View style={styles.chipsWrap}>{(['home','shop'] as const).map(mode => <Pressable key={mode} onPress={() => setServiceMode(mode)}
                  accessibilityRole="button" accessibilityState={{ selected: serviceMode === mode }} style={[styles.chip,serviceMode === mode && styles.chipActive]}>
                  <Text style={[styles.chipText,serviceMode === mode && styles.chipTextActive]}>{mode === 'home' ? 'Home service' : 'Visit shop'}</Text>
                </Pressable>)}</View>
                <Text style={styles.inputLabel}>Service Location *</Text>
                <View style={styles.iconInput}>
                  <MapPin size={16} color={FixNearColors.secondaryText} />
                  <TextInput
                    style={styles.iconInputInner}
                    value={serviceLocation}
                    onChangeText={setServiceLocation}
                    placeholder="Street, unit, city..."
                    placeholderTextColor={FixNearColors.secondaryText}
                  />
                </View>

                <Text style={styles.inputLabel}>Contact Phone</Text>
                <View style={styles.iconInput}>
                  <Phone size={16} color={FixNearColors.secondaryText} />
                  <TextInput
                    style={styles.iconInputInner}
                    value={contactPhone}
                    onChangeText={setContactPhone}
                    placeholder="+1 (555) 000-0000"
                    keyboardType="phone-pad"
                    placeholderTextColor={FixNearColors.secondaryText}
                  />
                </View>

                <Text style={styles.inputLabel}>Additional Instructions (Optional)</Text>
                <TextInput
                  style={styles.inputField}
                  value={instructions}
                  onChangeText={setInstructions}
                  placeholder="Gate code, parking notes..."
                  placeholderTextColor={FixNearColors.secondaryText}
                />

                {attachmentUri ? (
                  <View style={styles.photoPreviewBox}>
                    <Image source={{ uri: attachmentUri }} style={styles.photoPreview} />
                    <Pressable
                      onPress={() => setAttachmentUri(null)}
                      style={styles.removePhotoBtn}
                    >
                      <X size={15} color="#FFFFFF" />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable onPress={handlePickPhoto} style={styles.photoBtn}>
                    <Camera size={17} color={FixNearColors.primary} />
                    <Text style={styles.photoBtnText}>Attach Problem Photo (Optional)</Text>
                  </Pressable>
                )}
              </View>

              <Pressable onPress={handleProceedToSummary} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Review Booking Summary</Text>
              </Pressable>
            </View>
          )}

          {/* SCREEN 3 — BOOKING SUMMARY */}
          {step === 3 && (
            <View style={styles.sectionCol}>
              <View style={styles.card}>
                <Text style={styles.cardHeading}>Review & Confirm</Text>

                <SummaryRow label="Service" value={serviceTitle} />
                <SummaryRow label="Provider" value={providerName} />
                <SummaryRow label="Schedule" value={`${preferredDate} at ${preferredTime}`} />
                <SummaryRow label="Location" value={serviceLocation} />
                {contactPhone ? <SummaryRow label="Phone" value={contactPhone} /> : null}
                <SummaryRow label="Estimated Price" value={servicePrice} highlight />

                <View style={styles.problemBox}>
                  <Text style={styles.problemBoxLabel}>Problem Description</Text>
                  <Text style={styles.problemBoxText}>{problemDescription}</Text>
                </View>
              </View>

              {submitError && (
                <View style={styles.errorBox}>
                  <AlertCircle size={16} color="#DC2626" />
                  <Text style={styles.errorText}>{submitError}</Text>
                </View>
              )}

              <Pressable
                onPress={handleConfirmBooking}
                disabled={isSubmitting}
                style={[styles.primaryBtn, isSubmitting && { opacity: 0.7 }]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={FixNearColors.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>Confirm Booking</Text>
                )}
              </Pressable>

              <View style={styles.secondaryActionsRow}>
                <Pressable onPress={() => setStep(2)} style={styles.outlineBtn}>
                  <Text style={styles.outlineBtnText}>Edit Info</Text>
                </Pressable>
                <Pressable
                  onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                  style={[styles.outlineBtn, { borderColor: '#FECACA' }]}
                >
                  <Text style={[styles.outlineBtnText, { color: '#DC2626' }]}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* SCREEN 4 — BOOKING CONFIRMATION */}
          {step === 4 && (
            <View style={styles.card}>
              <Animated.View
                style={[styles.confirmCenter, { transform: [{ scale: confirmScale }] }]}
              >
                <CheckCircle size={64} color={FixNearColors.successGreen} strokeWidth={2.2} />
                <Text style={styles.confirmTitle}>Booking Requested!</Text>
                <Text style={styles.confirmSub}>
                  Reference ID: {createdBookingId} • Status: Pending
                </Text>
              </Animated.View>

              <SummaryRow label="Service" value={serviceTitle} />
              <SummaryRow label="Specialist" value={providerName} />
              <SummaryRow label="Schedule" value={`${preferredDate}, ${preferredTime}`} />

              <Pressable
                onPress={() => router.replace('/bookings')}
                style={[styles.primaryBtn, { marginTop: 8 }]}
              >
                <Calendar size={17} color={FixNearColors.white} />
                <Text style={styles.primaryBtnText}>View Booking</Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  router.replace({
                    pathname: '/messages',
                    params: { providerId, providerName },
                  })
                }
                style={styles.outlineBtn}
              >
                <MessageSquare size={17} color={FixNearColors.primary} />
                <Text style={[styles.outlineBtnText, { color: FixNearColors.primary }]}>
                  Message Provider
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SummaryRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text
        style={[styles.summaryValue, highlight && { color: FixNearColors.primary, fontWeight: '800' }]}
      >
        {value}
      </Text>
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
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  sectionCol: {
    gap: 16,
  },
  heroImgBox: {
    width: '100%',
    height: 190,
    borderRadius: 18,
    overflow: 'hidden',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  card: {
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 10,
  },
  categoryBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: FixNearColors.primary,
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  serviceTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  reviewCount: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  dot: {
    color: FixNearColors.secondaryText,
  },
  durationText: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  priceBig: {
    fontSize: 22,
    fontWeight: '900',
    color: FixNearColors.primary,
  },
  descText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    lineHeight: 19,
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  providerName: {
    fontSize: 15,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  providerSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  viewProfileLink: {
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  viewProfileLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    marginTop: 4,
  },
  inputField: {
    backgroundColor: FixNearColors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 12,
    fontSize: 14,
    color: FixNearColors.darkNavy,
  },
  iconInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: FixNearColors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    height: 44,
  },
  iconInputInner: {
    flex: 1,
    fontSize: 14,
    color: FixNearColors.darkNavy,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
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
    marginTop: 4,
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  photoPreviewBox: {
    position: 'relative',
    width: '100%',
    height: 150,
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
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  summaryLabel: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
    maxWidth: '62%',
    textAlign: 'right',
  },
  problemBox: {
    backgroundColor: FixNearColors.background,
    borderRadius: 10,
    padding: 12,
    gap: 4,
    marginTop: 4,
  },
  problemBoxLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.secondaryText,
  },
  problemBoxText: {
    fontSize: 13,
    color: FixNearColors.darkNavy,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    color: '#DC2626',
    flex: 1,
  },
  primaryBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: FixNearColors.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: FixNearColors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingVertical: 12,
    borderRadius: 12,
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  confirmCenter: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  confirmTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  confirmSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
});
