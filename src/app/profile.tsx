import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
  Linking,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ChevronRight,
  LogOut,
  Wrench,
  Settings,
  Heart,
  Calendar,
  HelpCircle,
  ArrowLeft,
  Building,
  MapPin,
  CheckCircle,
  X,
  Camera,
  Shield,
  MessageCircle,
  Star,
  Bell,
  Briefcase,
  FileText,
  Info,
  BookOpen,
  LifeBuoy,
  Zap,
} from 'lucide-react-native';
import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { BottomNavigation } from '@/components/bottom-navigation';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { pickImageFromDevice, uploadImageToSupabase } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { PreferredLocationSettings } from '@/components/preferred-location-settings';
import { usePreferredLocation } from '@/contexts/LocationContext';
import { areaLabel } from '@/lib/service-area';
import { registrationCredentialsError, phoneNumberError } from '@/lib/auth-validation';
import { ProviderOnboardingForm } from '@/components/provider-onboarding-form';
import { emptyProviderOnboarding, providerOnboardingError } from '@/lib/provider-onboarding';
import type { ProviderOnboarding } from '@/lib/provider-onboarding';

// ─── Types ───────────────────────────────────────────────────────────────────

type ProfileView = 'landing' | 'login' | 'register' | 'verify-email' | 'forgot-password' | 'profile';

interface UserData {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  accountType: string;
  initials: string;
  avatarColor: string;
}

interface LoginForm {
  email: string;
  password: string;
}

interface LoginErrors {
  email?: string;
  password?: string;
}

interface RegisterForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  accountType: 'Customer' | 'Service Provider';
  businessName?: string;
  serviceArea?: string;
  description?: string;
}

interface RegisterErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

// ─── Avatar colours palette ───────────────────────────────────────────────────

const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#DC2626', '#0891B2'];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

// ─── Shared sub-components ────────────────────────────────────────────────────

function FormInput({
  icon: Icon,
  placeholder,
  value,
  onChangeText,
  error,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  rightElement,
}: {
  icon: React.ComponentType<{ size: number; color: string; strokeWidth: number }>;
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  error?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'words' | 'sentences';
  rightElement?: React.ReactNode;
}) {
  return (
    <View style={styles.inputGroup}>
      <View style={[styles.inputRow, error ? styles.inputRowError : null]}>
        <Icon size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
        <TextInput
          style={styles.textInput}
          placeholder={placeholder}
          placeholderTextColor={FixNearColors.secondaryText}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType ?? 'default'}
          autoCapitalize={autoCapitalize ?? 'sentences'}
        />
        {rightElement}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

// ─── App version ─────────────────────────────────────────────────────────────
const APP_VERSION = '1.0.0';

// ─── Benefit items ───────────────────────────────────────────────────────────
const BENEFITS = [
  { icon: Briefcase, label: 'Book professional services', color: '#2563EB', bg: '#EFF6FF' },
  { icon: MessageCircle, label: 'Chat with providers', color: '#7C3AED', bg: '#F5F3FF' },
  { icon: Heart, label: 'Save favorite professionals', color: '#DC2626', bg: '#FEF2F2' },
  { icon: Calendar, label: 'Track service requests', color: '#059669', bg: '#ECFDF5' },
  { icon: Bell, label: 'Receive booking updates', color: '#D97706', bg: '#FFFBEB' },
  { icon: Star, label: 'Submit ratings & reviews', color: '#0891B2', bg: '#ECFEFF' },
];

// ─── Public menu items ────────────────────────────────────────────────────────
const PUBLIC_MENU_ITEMS = [
  { icon: Briefcase, label: 'Explore Services', action: () => router.push('/explore') },
  { icon: Info, label: 'About FixNear', action: 'about' },
  { icon: BookOpen, label: 'How FixNear Works', action: 'how-it-works' },
  { icon: LifeBuoy, label: 'Help & Support', action: 'support' },
  { icon: HelpCircle, label: 'Frequently Asked Questions', action: 'faq' },
  { icon: Shield, label: 'Privacy Policy', action: 'privacy' },
  { icon: FileText, label: 'Terms & Conditions', action: 'terms' },
];

// ─── Info modal content ───────────────────────────────────────────────────────
const INFO_CONTENT: Record<string, { title: string; body: string }> = {
  about: {
    title: 'About FixNear',
    body: 'FixNear is a local service marketplace that connects customers with skilled professionals for home repairs, maintenance, and other service needs. Our platform makes it easy to discover, book, and review service providers in your area.',
  },
  'how-it-works': {
    title: 'How FixNear Works',
    body: '1. Search for a service or browse categories.\n2. View provider profiles, ratings, and availability.\n3. Book a professional at a time that works for you.\n4. Chat directly with your provider.\n5. After the job, leave a rating and review.\n\nIt\'s that simple.',
  },
  support: {
    title: 'Help & Support',
    body: 'Need help? Our support team is ready to assist you.\n\n• Browse our FAQ section for quick answers.\n• For account issues, please log in and use the in-app support.\n• For general inquiries, visit our website.',
  },
  faq: {
    title: 'Frequently Asked Questions',
    body: 'Q: Is FixNear free to use?\nA: Browsing and searching are always free. Service fees apply when you book.\n\nQ: How are professionals verified?\nA: Providers go through an approval review before they can offer services.\n\nQ: Can I cancel a booking?\nA: Yes. Cancellation policies vary by provider. Check the booking details.\n\nQ: How do I become a provider?\nA: Create a Service Provider account and complete your profile.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'FixNear collects only the information needed to provide and improve the service. Your personal data is never sold to third parties. We use industry-standard encryption for all data in transit and at rest.\n\nYou may request deletion of your account and associated data at any time by contacting support.',
  },
  terms: {
    title: 'Terms & Conditions',
    body: 'By using FixNear, you agree to our terms of service. Users must be 18 or older. Providers are independent contractors, not employees of FixNear. FixNear is a platform that facilitates connections but is not responsible for the quality of services provided.\n\nFull terms are available on our website.',
  },
};

// ─── GuestProfilePage component ───────────────────────────────────────────────
function GuestProfilePage({
  onLogin,
  onRegister,
  insets,
}: {
  onLogin: () => void;
  onRegister: (asProvider?: boolean) => void;
  insets: { top: number; bottom: number };
}) {
  // Entrance animations
  const [heroAnim] = useState(() => new Animated.Value(0));
  const [benefitsAnim] = useState(() => new Animated.Value(0));
  const [proCardAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.stagger(80, [
      Animated.spring(heroAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
      Animated.spring(benefitsAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
      Animated.spring(proCardAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
    ]).start();
  }, [heroAnim, benefitsAnim, proCardAnim]);

  const heroStyle = {
    opacity: heroAnim,
    transform: [{ translateY: heroAnim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
  };
  const benefitsStyle = {
    opacity: benefitsAnim,
    transform: [{ translateY: benefitsAnim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
  };
  const proCardStyle = {
    opacity: proCardAnim,
    transform: [{ translateY: proCardAnim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
  };

  // Info modal
  const [infoModal, setInfoModal] = useState<string | null>(null);
  const infoContent = infoModal ? INFO_CONTENT[infoModal] : null;

  const handleMenuAction = (action: string | (() => void)) => {
    if (typeof action === 'function') {
      action();
    } else if (action in INFO_CONTENT) {
      setInfoModal(action);
    }
  };

  return (
    <View style={[gStyles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[gStyles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── HERO SECTION ── */}
        <Animated.View style={[gStyles.heroSection, heroStyle]}>
          {/* Logo */}
          <View style={gStyles.logoWrap}>
            <View style={gStyles.logoBadge}>
              <Wrench size={28} color="#FFFFFF" strokeWidth={2.5} />
            </View>
            <View style={gStyles.logoGlow} />
          </View>

          <Text style={gStyles.brandName}>FixNear</Text>
          <Text style={gStyles.heroHeading}>Welcome to FixNear</Text>
          <Text style={gStyles.heroDesc}>
            Your trusted connection to local repair and service professionals.
          </Text>

          {/* CTA Buttons */}
          <View style={gStyles.ctaGroup}>
            <Pressable
              style={({ pressed }) => [gStyles.primaryBtn, pressed && gStyles.pressed]}
              onPress={onLogin}
              accessibilityLabel="Sign In"
            >
              <User size={18} color="#FFFFFF" strokeWidth={2.5} style={{ marginRight: 8 }} />
              <Text style={gStyles.primaryBtnText}>Sign In</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [gStyles.outlineBtn, pressed && gStyles.pressed]}
              onPress={() => onRegister()}
              accessibilityLabel="Create an Account"
            >
              <Text style={gStyles.outlineBtnText}>Create an Account</Text>
            </Pressable>
          </View>

          {/* Guest browse hint */}
          <Pressable onPress={() => router.push('/explore')} style={gStyles.exploreLink}>
            <Text style={gStyles.exploreLinkText}>Browse services without an account</Text>
            <ChevronRight size={14} color={FixNearColors.secondaryText} strokeWidth={2} />
          </Pressable>
        </Animated.View>

        {/* ── BENEFITS SECTION ── */}
        <Animated.View style={[gStyles.section, benefitsStyle]}>
          <Text style={gStyles.sectionLabel}>FEATURES</Text>
          <Text style={gStyles.sectionTitle}>Unlock more with FixNear</Text>
          <Text style={gStyles.sectionDesc}>
            Create a free account to access the full FixNear experience.
          </Text>

          <View style={gStyles.benefitsGrid}>
            {BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <View key={item.label} style={gStyles.benefitCard}>
                  <View style={[gStyles.benefitIconWrap, { backgroundColor: item.bg }]}>
                    <Icon size={18} color={item.color} strokeWidth={2.2} />
                  </View>
                  <Text style={gStyles.benefitLabel}>{item.label}</Text>
                </View>
              );
            })}
          </View>
        </Animated.View>

        {/* ── BECOME A PROFESSIONAL CARD ── */}
        <Animated.View style={[gStyles.section, proCardStyle]}>
          <Pressable
            style={({ pressed }) => [gStyles.proCard, pressed && gStyles.pressed]}
            onPress={() => onRegister(true)}
            accessibilityLabel="Become a Professional – Get Started"
          >
            <View style={gStyles.proCardIconWrap}>
              <Zap size={24} color="#FFFFFF" strokeWidth={2.4} />
            </View>
            <View style={gStyles.proCardContent}>
              <Text style={gStyles.proCardTitle}>Become a Professional</Text>
              <Text style={gStyles.proCardDesc}>
                Showcase your skills, connect with customers, and grow your business.
              </Text>
              <View style={gStyles.proCardBtn}>
                <Text style={gStyles.proCardBtnText}>Get Started</Text>
                <ChevronRight size={14} color={FixNearColors.primary} strokeWidth={2.5} />
              </View>
            </View>
          </Pressable>
        </Animated.View>

        {/* ── PUBLIC MENU ── */}
        <View style={gStyles.section}>
          <Text style={gStyles.sectionLabel}>QUICK LINKS</Text>
          <View style={gStyles.menuCard}>
            {PUBLIC_MENU_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isLast = idx === PUBLIC_MENU_ITEMS.length - 1;
              return (
                <Pressable
                  key={item.label}
                  style={({ pressed }) => [
                    gStyles.menuItem,
                    !isLast && gStyles.menuItemBorder,
                    pressed && gStyles.menuItemPressed,
                  ]}
                  onPress={() => handleMenuAction(item.action)}
                  accessibilityLabel={item.label}
                >
                  <View style={gStyles.menuIconWrap}>
                    <Icon size={16} color={FixNearColors.primary} strokeWidth={2} />
                  </View>
                  <Text style={gStyles.menuLabel}>{item.label}</Text>
                  <ChevronRight size={16} color={FixNearColors.secondaryText} strokeWidth={2} />
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* ── FOOTER ── */}
        <View style={gStyles.footer}>
          <View style={gStyles.footerLogo}>
            <Wrench size={14} color={FixNearColors.secondaryText} strokeWidth={2} />
            <Text style={gStyles.footerBrand}>FixNear</Text>
          </View>
          <Text style={gStyles.footerVersion}>Version {APP_VERSION}</Text>
          <Text style={gStyles.footerCopy}>© {new Date().getFullYear()} FixNear. All rights reserved.</Text>
        </View>
      </ScrollView>

      {/* Info Modal */}
      <Modal
        visible={!!infoModal}
        transparent
        animationType="slide"
        onRequestClose={() => setInfoModal(null)}
      >
        <View style={gStyles.modalOverlay}>
          <View style={gStyles.modalContent}>
            <View style={gStyles.modalHeader}>
              <Text style={gStyles.modalTitle}>{infoContent?.title}</Text>
              <Pressable onPress={() => setInfoModal(null)} hitSlop={12}>
                <X size={20} color={FixNearColors.darkNavy} strokeWidth={2} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 320 }}>
              <Text style={gStyles.modalBody}>{infoContent?.body}</Text>
            </ScrollView>
            <Pressable style={gStyles.modalCloseBtn} onPress={() => setInfoModal(null)}>
              <Text style={gStyles.modalCloseBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <BottomNavigation />
    </View>
  );
}

// ─── GuestProfilePage styles ──────────────────────────────────────────────────
const gStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  scrollContent: {
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },

  // Hero
  heroSection: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 28,
    alignItems: 'center',
  },
  logoWrap: {
    position: 'relative',
    marginBottom: 16,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: FixNearColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: FixNearColors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10 },
      android: { elevation: 8 },
      web: { boxShadow: '0 6px 20px rgba(37,99,235,0.3)' },
    }),
  } as any,
  logoGlow: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: FixNearColors.primary,
    opacity: 0.12,
    top: 6,
    left: 6,
  },
  brandName: {
    fontSize: 30,
    fontWeight: '900',
    color: FixNearColors.primary,
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  heroHeading: {
    fontSize: 24,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  heroDesc: {
    fontSize: 15,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
    paddingHorizontal: 8,
  },
  ctaGroup: {
    width: '100%',
    gap: 12,
  },
  primaryBtn: {
    backgroundColor: FixNearColors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    minHeight: 52,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: FixNearColors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    backgroundColor: '#FFFFFF',
  },
  outlineBtnText: {
    color: FixNearColors.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: { opacity: 0.72 },
  exploreLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    gap: 4,
    paddingVertical: 6,
  },
  exploreLinkText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },

  // Section
  section: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: FixNearColors.primary,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  sectionDesc: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    marginBottom: 16,
    lineHeight: 20,
  },

  // Benefits grid
  benefitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  benefitCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 1 },
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
    }),
  } as any,
  benefitIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
    lineHeight: 16,
  },

  // Pro card
  proCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    padding: 18,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6 },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 8px rgba(0,0,0,0.08)' },
    }),
  } as any,
  proCardIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: FixNearColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  proCardContent: {
    flex: 1,
    gap: 4,
  },
  proCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    letterSpacing: -0.2,
  },
  proCardDesc: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    lineHeight: 18,
  },
  proCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 2,
  },
  proCardBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.primary,
  },

  // Public menu
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 1 },
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
    }),
  } as any,
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  menuItemPressed: { backgroundColor: '#F8FAFC' },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: FixNearColors.darkNavy,
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 24,
    gap: 4,
  },
  footerLogo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  footerBrand: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.secondaryText,
  },
  footerVersion: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  footerCopy: {
    fontSize: 11,
    color: '#94A3B8',
  },

  // Info modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    flex: 1,
    paddingRight: 12,
  },
  modalBody: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 22,
  },
  modalCloseBtn: {
    backgroundColor: FixNearColors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const preferredLocation = usePreferredLocation();
  const insets = useSafeAreaInsets();
  const {
    user: authUser,
    profile,
    providerDetail,
    profileError,
    completeProfile,
    completeProviderSetup,
    signInWithGoogle,
    isConfigured,
    signIn,
    signUp,
    resendVerificationEmail,
    resetPassword,
    updateProfile,
    refreshProfile,
    signOut,
  } = useAuth();
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // ── Top-level state ──
  const [view, setView] = useState<ProfileView>('landing');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const registrationPending = useRef(false);
  const [registrationError, setRegistrationError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [guestUser, setGuestUser] = useState<UserData | null>(null);
  const [providerSetup, setProviderSetup] = useState<ProviderOnboarding>(emptyProviderOnboarding);
  const hydratedProvider = useRef<string | null>(null);
  useEffect(() => {
    if (!authUser) { hydratedProvider.current = null; return; }
    if (!providerDetail || hydratedProvider.current === authUser.id) return;
    hydratedProvider.current = authUser.id;
    setProviderSetup({ businessName: providerDetail.business_name || '', category: providerDetail.service_category_id || '',
      description: providerDetail.description || '', homeService: providerDetail.home_service ?? true,
      shopService: providerDetail.shop_service ?? false, primaryArea: providerDetail.primary_service_area || null,
      coverage: providerDetail.service_areas || [], store: providerDetail.store_location || null });
  }, [authUser, providerDetail]);
  useEffect(() => {
    if (view === 'profile' && profile?.account_type === 'Customer') router.replace('/');
  }, [view, profile?.account_type]);
  const handleGoogle = async () => {
    if (registrationPending.current) return;
    registrationPending.current = true; setIsSubmitting(true); setRegistrationError(''); setLoginError('');
    try {
      const result = await signInWithGoogle();
      if (result.error) { setRegistrationError(result.error); setLoginError(result.error); }
    } finally { registrationPending.current = false; setIsSubmitting(false); }
  };

  // Active user data derived from Supabase profile or guest session
  const activeUser: UserData | null = profile
    ? {
        id: profile.id,
        name: `${profile.first_name} ${profile.last_name}`.trim(),
        email: profile.email,
        phone: profile.phone || '',
        accountType: profile.account_type,
        initials: getInitials(`${profile.first_name} ${profile.last_name}`),
        avatarColor: getAvatarColor(`${profile.first_name} ${profile.last_name}`),
      }
    : guestUser;

  // Derive active view: authenticated users see 'profile', unauthenticated see view state
  const currentView: ProfileView = (profile || guestUser) ? 'profile' : view;

  const user = activeUser;
  const isLoading = isSubmitting;

  // ── Login form state ──
  const [loginForm, setLoginForm] = useState<LoginForm>({ email: '', password: '' });
  const [loginErrors, setLoginErrors] = useState<LoginErrors>({});
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // ── Forgot password state ──
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | undefined>();
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // ── Register form state ──
  const [registerForm, setRegisterForm] = useState<RegisterForm>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    accountType: 'Customer',
    businessName: '',
    serviceArea: '',
    description: '',
  });
  const [registerErrors, setRegisterErrors] = useState<RegisterErrors>({});
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);

  // ── Profile & Provider Dashboard state (unconditional hooks at top level) ──
  const [activeAccountType, setActiveAccountType] = useState<string>(
    user?.accountType ?? 'Customer'
  );
  const [providerAvailable, setProviderAvailable] = useState(true);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const handleRemoveAvatar = async () => {
    const res = await updateProfile({ avatar_url: null });
    if (res.error) {
      Alert.alert('Remove Failed', res.error);
    } else {
      Alert.alert('Removed', 'Your profile picture has been removed.');
    }
  };

  const handleChangePassword = async () => {
    if (newPasswordInput.trim().length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (!isConfigured) {
      Alert.alert('Demo Mode', 'Password change requires live Supabase configuration.');
      return;
    }
    setIsUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPasswordInput.trim() });
    setIsUpdatingPassword(false);
    if (error) {
      Alert.alert('Update Failed', error.message);
      return;
    }
    setNewPasswordInput('');
    setShowSettingsModal(false);
    Alert.alert('Password Updated', 'Your password has been changed securely.');
  };

  // Profile editable fields
  const [editName, setEditName] = useState(user?.name ?? 'Alex Johnson');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '+1 (555) 382-9102');

  // Provider services state
  const [customServices, setCustomServices] = useState([
    { id: 's1', title: 'Diagnostic & Inspection', price: '$45' },
    { id: 's2', title: 'Standard Repair & Part Replace', price: '$65/hr' },
    { id: 's3', title: 'Complete Overhaul & Maintenance', price: '$120' },
  ]);
  const [newSrvTitle, setNewSrvTitle] = useState('');
  const [newSrvPrice, setNewSrvPrice] = useState('');
  const [savingService, setSavingService] = useState(false);
  const servicePending = useRef(false);
  const [serviceError, setServiceError] = useState('');
  const [liveServices, setLiveServices] = useState<{ owner: string; items: typeof customServices }>({ owner: '', items: [] });
  useEffect(() => {
    let active = true;
    if (!profile || profile.account_type !== 'Service Provider' || !isConfigured) return;
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
    void supabase.from('services').select('id,title,price').eq('provider_id', profile.id).order('created_at').abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) { setServiceError(error.message); return; }
        setLiveServices({ owner: profile.id, items: (data || []).map(item => ({ id: item.id, title: item.title, price: `PHP ${Number(item.price).toFixed(2)}` })) });
      }).finally(() => clearTimeout(timer));
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [profile, isConfigured]);
  const displayedServices = profile ? liveServices.owner === profile.id ? liveServices.items : [] : customServices;

  // Provider incoming requests state
  const [incomingRequests, setIncomingRequests] = useState([
    {
      id: 'req-1',
      customer: 'Sarah Jenkins',
      service: 'Aircon Water Leak & Cleaning',
      time: 'Tomorrow at 10:00 AM',
      address: '452 Elm Street, Downtown',
      price: '$65',
      status: 'pending',
    },
    {
      id: 'req-2',
      customer: 'Michael Torres',
      service: 'Motorcycle Chain & Oil Change',
      time: 'Friday at 2:30 PM',
      address: '891 Oak Avenue, West End',
      price: '$50',
      status: 'pending',
    },
  ]);

  // ── Helpers ──
  const resetForms = () => {
    setLoginForm({ email: '', password: '' });
    setLoginErrors({});
    setShowLoginPassword(false);
    setForgotEmail('');
    setForgotError(undefined);
    setForgotSuccess(false);
    setRegisterForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      accountType: 'Customer',
      businessName: '',
      serviceArea: '',
      description: '',
    });
    setRegisterErrors({});
    setShowRegPassword(false);
    setShowRegConfirm(false);
  };

  // ── Forgot Password handler ──
  const handleForgotPassword = async () => {
    if (registrationPending.current) return;
    if (!forgotEmail.trim()) {
      setForgotError('Email is required');
      return;
    }
    setForgotError(undefined);
    registrationPending.current = true;
    setIsSubmitting(true);
    const { error } = await resetPassword(forgotEmail.trim());
    setIsSubmitting(false);
    registrationPending.current = false;

    if (error) {
      setForgotError(error);
      Alert.alert('Reset Failed', error);
      return;
    }

    setForgotSuccess(true);
  };

  // ── Login handler ──
  const handleLogin = async () => {
    if (registrationPending.current) return;
    setLoginError('');
    const errors: LoginErrors = {};
    if (!loginForm.email.trim()) errors.email = 'Email is required';
    if (!loginForm.password) errors.password = 'Password is required';
    setLoginErrors(errors);
    if (Object.keys(errors).length > 0) return;

    registrationPending.current = true;
    setIsSubmitting(true);
    const { error } = await signIn(loginForm.email, loginForm.password);
    setIsSubmitting(false);
    registrationPending.current = false;

    if (error) {
      setLoginError(error);
      Alert.alert('Login Failed', error);
      return;
    }

    setView('profile');
    resetForms();
  };

  // ── Register handler ──
  const handleRegister = async () => {
    if (registrationPending.current) return;
    setRegistrationError('');
    const errors: RegisterErrors = {};
    if (!registerForm.firstName.trim()) errors.firstName = 'First name is required';
    if (!registerForm.lastName.trim()) errors.lastName = 'Last name is required';
    if (!registerForm.email.trim()) errors.email = 'Email is required';
    if (!registerForm.phone.trim()) errors.phone = 'Phone number is required';
    else if (phoneNumberError(registerForm.phone)) errors.phone = phoneNumberError(registerForm.phone) || undefined;
    if (!registerForm.password) errors.password = 'Password is required';
    if (!registerForm.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (registerForm.password !== registerForm.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    setRegisterErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const credentialsError = registrationCredentialsError(registerForm.email, registerForm.password);
    if (credentialsError) { setRegistrationError(credentialsError); return; }
    if (registerForm.accountType === 'Service Provider') {
      const businessError = providerOnboardingError(providerSetup);
      if (businessError) { setRegistrationError(businessError); return; }
    }

    registrationPending.current = true;
    setIsSubmitting(true);
    try {
      const { error, needsConfirmation } = await signUp({
        firstName: registerForm.firstName,
        lastName: registerForm.lastName,
        email: registerForm.email,
        phone: registerForm.phone,
        password: registerForm.password,
        accountType: registerForm.accountType,
        businessName: registerForm.businessName,
        serviceArea: registerForm.serviceArea,
        description: registerForm.description,
        ...(registerForm.accountType === 'Service Provider' ? { providerSetup } : {}),
      });

      if (error) {
        setRegistrationError(error);
        Alert.alert('Registration Failed', error);
        return;
      }

      const submittedEmail = registerForm.email.trim();
      resetForms();

      if (needsConfirmation) {
        setPendingVerifyEmail(submittedEmail);
        setResendCooldown(60);
        setView('verify-email');
      } else {
        setView('profile');
      }
    } catch (err) {
      setRegistrationError(err instanceof Error ? err.message : 'Registration failed. Please retry.');
    } finally {
      registrationPending.current = false;
      setIsSubmitting(false);
    }
  };

  // ── Logout handler ──
  const handleLogout = () => {
    const logout = async () => {
      try { await signOut(); setGuestUser(null); setView('landing'); }
      catch (err) { setRegistrationError(err instanceof Error ? err.message : 'Could not log out. Please retry.'); }
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Log out of FixNear?')) void logout();
      return;
    }
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  // ── Guest handler ──
  const handleGuest = () => {
    setGuestUser({
      name: 'Guest User',
      email: 'guest@fixnear.com',
      accountType: 'Customer',
      initials: 'GU',
      avatarColor: '#64748B',
    });
    setView('profile');
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // VIEW 1 — Logged-Out Landing
  // ═══════════════════════════════════════════════════════════════════════════
  if (authUser && !profile) {
    return (
      <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.landingContainer} keyboardShouldPersistTaps="handled">
          <Text style={styles.landingHeading}>Complete your profile</Text>
          <Text style={styles.landingDesc}>
            You are signed in as {authUser.email}. Add your details to finish setting up your account.
          </Text>
          {profileError ? <Text style={styles.errorText}>{profileError}</Text> : null}
          {registrationError ? <Text accessibilityRole="alert" style={styles.errorText}>{registrationError}</Text> : null}
          <FormInput icon={User} placeholder="First name" value={registerForm.firstName}
            onChangeText={(firstName) => setRegisterForm((form) => ({ ...form, firstName }))} />
          <FormInput icon={User} placeholder="Last name" value={registerForm.lastName}
            onChangeText={(lastName) => setRegisterForm((form) => ({ ...form, lastName }))} />
          <FormInput icon={Phone} placeholder="Phone (required for professionals)" value={registerForm.phone} keyboardType="phone-pad"
            onChangeText={(phone) => setRegisterForm((form) => ({ ...form, phone }))} />
          {(['Customer', 'Service Provider'] as const).map((accountType) => (
            <Pressable key={accountType} accessibilityRole="radio"
              accessibilityState={{ checked: registerForm.accountType === accountType }}
              style={styles.primaryBtn} disabled={isSubmitting}
              onPress={() => setRegisterForm((form) => ({ ...form, accountType }))}>
              <Text style={styles.primaryBtnText}>{registerForm.accountType === accountType ? '✓ ' : ''}{accountType}</Text>
            </Pressable>
          ))}
          <Pressable style={styles.primaryBtn} disabled={isSubmitting} onPress={async () => {
            if (isSubmitting) return;
            setIsSubmitting(true);
            const result = await completeProfile(registerForm);
            setIsSubmitting(false);
            if (result.error) { setRegistrationError(result.error); Alert.alert('Profile setup failed', result.error); }
            else if (registerForm.accountType === 'Customer') router.replace('/');
          }}>
            {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>Save profile</Text>}
          </Pressable>
          <Pressable style={styles.primaryBtn} disabled={isSubmitting} onPress={() => void refreshProfile()}>
            <Text style={styles.primaryBtnText}>Retry loading profile</Text>
          </Pressable>
          <Pressable style={styles.primaryBtn} disabled={isSubmitting} onPress={() => void signOut()}>
            <Text style={styles.primaryBtnText}>Sign out</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  if (profile?.account_type === 'Service Provider' && providerDetail && !providerDetail.onboarding_completed_at) {
    return <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.formContainer, { paddingBottom: insets.bottom + 30 }]}>
        <Text style={styles.formTitle}>Complete professional setup</Text>
        <Text style={styles.formSubtitle}>Confirm your business information before offering services.</Text>
        {profileError || registrationError ? <Text accessibilityRole="alert" style={styles.errorText}>{profileError || registrationError}</Text> : null}
        <ProviderOnboardingForm value={providerSetup} onChange={setProviderSetup} disabled={isSubmitting} />
        <Pressable style={styles.primaryBtn} disabled={isSubmitting} onPress={async () => {
          if (registrationPending.current) return;
          registrationPending.current = true; setIsSubmitting(true); setRegistrationError('');
          try { const result = await completeProviderSetup(providerSetup); if (result.error) setRegistrationError(result.error); }
          finally { registrationPending.current = false; setIsSubmitting(false); }
        }}>{isSubmitting ? <ActivityIndicator color="white" /> : <Text style={styles.primaryBtnText}>Save business setup</Text>}</Pressable>
        <Pressable style={styles.backBtn} onPress={() => router.push('/')}><Text style={styles.switchLink}>Browse FixNear</Text></Pressable>
      </ScrollView>
    </KeyboardAvoidingView>;
  }

  if (currentView === 'landing') {
    return <GuestProfilePage
      onLogin={() => setView('login')}
      onRegister={(asProvider?: boolean) => {
        if (asProvider) setRegisterForm(f => ({ ...f, accountType: 'Service Provider' }));
        setView('register');
      }}
      insets={insets}
    />;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // VIEW 2 — Login Form
  // ═══════════════════════════════════════════════════════════════════════════
  if (currentView === 'login') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        {/* Back button */}
        <Pressable
          style={[styles.backBtn, { marginTop: 8 }]}
          onPress={() => { setLoginErrors({}); setView('landing'); }}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={22} color={FixNearColors.darkNavy} strokeWidth={2} />
        </Pressable>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={[styles.formContainer, { paddingBottom: insets.bottom + 24 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.formTitle}>Welcome Back</Text>
            {loginError ? <Text accessibilityRole="alert" style={styles.errorText}>{loginError}</Text> : null}
            <Text style={styles.formSubtitle}>Sign in to your FixNear account</Text>
            <Pressable accessibilityRole="button" style={styles.primaryBtn} disabled={isSubmitting} onPress={() => void handleGoogle()}>
              {isSubmitting ? <ActivityIndicator color="white" /> : <Text style={styles.primaryBtnText}>Continue with Google</Text>}
            </Pressable>
            <Text style={styles.formSubtitle}>or use your email and password</Text>

            <FormInput
              icon={Mail}
              placeholder="Email address"
              value={loginForm.email}
              onChangeText={(t) => setLoginForm((f) => ({ ...f, email: t }))}
              error={loginErrors.email}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <FormInput
              icon={Lock}
              placeholder="Password"
              value={loginForm.password}
              onChangeText={(t) => setLoginForm((f) => ({ ...f, password: t }))}
              error={loginErrors.password}
              secureTextEntry={!showLoginPassword}
              autoCapitalize="none"
              rightElement={
                <Pressable accessibilityRole="button" accessibilityLabel={showLoginPassword ? 'Hide login password' : 'Show login password'} onPress={() => setShowLoginPassword((v) => !v)} hitSlop={8}>
                  {showLoginPassword ? (
                    <EyeOff size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
                  ) : (
                    <Eye size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
                  )}
                </Pressable>
              }
            />

            <Pressable
              onPress={() => {
                setForgotEmail(loginForm.email);
                setForgotSuccess(false);
                setView('forgot-password');
              }}
              style={styles.forgotBtn}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.primaryBtn, { marginTop: 8 }, pressed && styles.pressed]}
              onPress={handleLogin}
              disabled={isLoading}
              accessibilityLabel="Login"
            >
              {isLoading ? (
                <ActivityIndicator color={FixNearColors.white} size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Login</Text>
              )}
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Don&apos;t have an account? </Text>
              <Pressable onPress={() => { setLoginErrors({}); setView('register'); }}>
                <Text style={styles.switchLink}>Register</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // VIEW 3 — Registration Form
  // ═══════════════════════════════════════════════════════════════════════════
  if (currentView === 'register') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        {/* Back button */}
        <Pressable
          style={[styles.backBtn, { marginTop: 8 }]}
          onPress={() => { setRegisterErrors({}); setView('landing'); }}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={22} color={FixNearColors.darkNavy} strokeWidth={2} />
        </Pressable>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={[styles.formContainer, { paddingBottom: insets.bottom + 24 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.formTitle}>Create Account</Text>
            {registrationError ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorText}>{registrationError}</Text> : null}
            <Pressable accessibilityRole="button" style={styles.primaryBtn} disabled={isSubmitting} onPress={() => void handleGoogle()}>
              {isSubmitting ? <ActivityIndicator color="white" /> : <Text style={styles.primaryBtnText}>Continue with Google</Text>}
            </Pressable>
            <Text style={styles.formSubtitle}>With Google, choose your account type and complete your information after sign-in.</Text>

            <FormInput
              icon={User}
              placeholder="First Name"
              value={registerForm.firstName}
              onChangeText={(t) => setRegisterForm((f) => ({ ...f, firstName: t }))}
              error={registerErrors.firstName}
              autoCapitalize="words"
            />

            <FormInput
              icon={User}
              placeholder="Last Name"
              value={registerForm.lastName}
              onChangeText={(t) => setRegisterForm((f) => ({ ...f, lastName: t }))}
              error={registerErrors.lastName}
              autoCapitalize="words"
            />

            <FormInput
              icon={Mail}
              placeholder="Email address"
              value={registerForm.email}
              onChangeText={(t) => setRegisterForm((f) => ({ ...f, email: t }))}
              error={registerErrors.email}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <FormInput
              icon={Phone}
              placeholder="Phone Number"
              value={registerForm.phone}
              onChangeText={(t) => setRegisterForm((f) => ({ ...f, phone: t }))}
              error={registerErrors.phone}
              keyboardType="phone-pad"
              autoCapitalize="none"
            />

            <FormInput
              icon={Lock}
              placeholder="Password"
              value={registerForm.password}
              onChangeText={(t) => setRegisterForm((f) => ({ ...f, password: t }))}
              error={registerErrors.password}
              secureTextEntry={!showRegPassword}
              autoCapitalize="none"
              rightElement={
                <Pressable accessibilityRole="button" accessibilityLabel={showRegPassword ? 'Hide password' : 'Show password'} onPress={() => setShowRegPassword((v) => !v)} hitSlop={8}>
                  {showRegPassword ? (
                    <EyeOff size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
                  ) : (
                    <Eye size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
                  )}
                </Pressable>
              }
            />

            <FormInput
              icon={Lock}
              placeholder="Confirm Password"
              value={registerForm.confirmPassword}
              onChangeText={(t) => setRegisterForm((f) => ({ ...f, confirmPassword: t }))}
              error={registerErrors.confirmPassword}
              secureTextEntry={!showRegConfirm}
              autoCapitalize="none"
              rightElement={
                <Pressable accessibilityRole="button" accessibilityLabel={showRegConfirm ? 'Hide confirmation password' : 'Show confirmation password'} onPress={() => setShowRegConfirm((v) => !v)} hitSlop={8}>
                  {showRegConfirm ? (
                    <EyeOff size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
                  ) : (
                    <Eye size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
                  )}
                </Pressable>
              }
            />

            {/* Account type selector */}
            <Text style={styles.selectorLabel}>Account Type</Text>
            <View style={styles.accountTypeRow}>
              {(['Customer', 'Service Provider'] as const).map((type) => (
                <Pressable
                  key={type}
                  style={[
                    styles.accountTypeBtn,
                    registerForm.accountType === type && styles.accountTypeBtnActive,
                  ]}
                  onPress={() => setRegisterForm((f) => ({ ...f, accountType: type }))}
                  accessibilityLabel={type}
                  accessibilityState={{ selected: registerForm.accountType === type }}
                >
                  <Text
                    style={[
                      styles.accountTypeBtnText,
                      registerForm.accountType === type && styles.accountTypeBtnTextActive,
                    ]}
                  >
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Provider-specific details */}
            {registerForm.accountType === 'Service Provider' && (
              <ProviderOnboardingForm value={providerSetup} onChange={setProviderSetup} disabled={isSubmitting} />
            )}

            <Pressable
              style={({ pressed }) => [styles.primaryBtn, { marginTop: 16 }, pressed && styles.pressed]}
              onPress={handleRegister}
              disabled={isLoading}
              accessibilityLabel="Create Account"
            >
              {isLoading ? (
                <ActivityIndicator color={FixNearColors.white} size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Create Account</Text>
              )}
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Already have an account? </Text>
              <Pressable onPress={() => { setRegisterErrors({}); setView('login'); }}>
                <Text style={styles.switchLink}>Login</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // VIEW 4B — Verify Email Screen
  // ═══════════════════════════════════════════════════════════════════════════
  if (currentView === 'verify-email') {
    const handleResend = async () => {
      if (resendCooldown > 0 || !pendingVerifyEmail || registrationPending.current) return;
      registrationPending.current = true; setRegistrationError('');
      setIsSubmitting(true);
      const { error } = await resendVerificationEmail(pendingVerifyEmail);
      setIsSubmitting(false);
      registrationPending.current = false;
      if (error) {
        setRegistrationError(error);
        Alert.alert('Resend Failed', error);
      } else {
        setResendCooldown(60);
        setRegistrationError('A new confirmation link has been sent. Check your inbox and spam folder.');
        Alert.alert('Email Sent', 'A new verification link has been sent to your inbox.');
      }
    };

    const handleCheckVerification = async () => {
      setIsSubmitting(true);
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        await refreshProfile();
        setIsSubmitting(false);
        setView('profile');
      } else {
        setIsSubmitting(false);
        setRegistrationError('Open the confirmation link in your email, then sign in. Checking here cannot confirm an email address.');
        Alert.alert(
          'Not Verified Yet',
          'Please click the verification link sent to your email, then tap Sign In.'
        );
      }
    };

    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <Pressable
          style={[styles.backBtn, { marginTop: 8 }]}
          onPress={() => setView('login')}
          accessibilityLabel="Go back to login"
        >
          <ArrowLeft size={22} color={FixNearColors.darkNavy} strokeWidth={2} />
        </Pressable>

        <ScrollView
          contentContainerStyle={[styles.formContainer, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.successBox}>
            <Mail size={40} color={FixNearColors.primary} />
            <Text style={styles.successTitle}>Verify Your Email</Text>
            {registrationError ? <Text accessibilityLiveRegion="polite" style={styles.formSubtitle}>{registrationError}</Text> : null}
            <Text style={styles.successDesc}>
              We sent a verification link to {pendingVerifyEmail || 'your email'}. Open the link
              in your inbox to activate your FixNear account.
            </Text>

            <Pressable
              style={[styles.primaryBtn, { marginTop: 16, width: '100%' }]}
              onPress={() => Linking.openURL('mailto:')}
            >
              <Text style={styles.primaryBtnText}>Open Email App</Text>
            </Pressable>

            <Pressable
              style={[styles.outlineBtn, { marginTop: 10, width: '100%' }]}
              onPress={handleCheckVerification}
              disabled={isLoading}
            >
              <Text style={styles.outlineBtnText}>I&apos;ve Verified — Check Status</Text>
            </Pressable>

            <Pressable
              style={{ marginTop: 14 }}
              onPress={handleResend}
              disabled={resendCooldown > 0 || isLoading}
            >
              <Text style={styles.switchLink}>
                {resendCooldown > 0
                  ? `Resend verification email in ${resendCooldown}s`
                  : 'Resend Verification Email'}
              </Text>
            </Pressable>

            <Pressable style={{ marginTop: 14 }} onPress={() => setView('login')}>
              <Text style={styles.switchText}>Back to Sign In</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // VIEW 5 — Forgot Password Form
  // ═══════════════════════════════════════════════════════════════════════════
  if (currentView === 'forgot-password') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <Pressable
          style={[styles.backBtn, { marginTop: 8 }]}
          onPress={() => { setForgotError(undefined); setView('login'); }}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={22} color={FixNearColors.darkNavy} strokeWidth={2} />
        </Pressable>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={[styles.formContainer, { paddingBottom: insets.bottom + 24 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.formTitle}>Reset Password</Text>
            <Text style={styles.formSubtitle}>
              Enter your registered email address and we will send you a password reset link.
            </Text>

            {forgotSuccess ? (
              <View style={styles.successBox}>
                <CheckCircle size={36} color="#16A34A" />
                <Text style={styles.successTitle}>Instructions Sent!</Text>
                <Text style={styles.successDesc}>
                  Please check your email inbox for password reset instructions.
                </Text>
                <Pressable
                  style={[styles.primaryBtn, { marginTop: 16 }]}
                  onPress={() => setView('login')}
                >
                  <Text style={styles.primaryBtnText}>Return to Login</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <FormInput
                  icon={Mail}
                  placeholder="Email address"
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  error={forgotError}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <Pressable
                  style={({ pressed }) => [styles.primaryBtn, { marginTop: 8 }, pressed && styles.pressed]}
                  onPress={handleForgotPassword}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator color={FixNearColors.white} size="small" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Send Reset Link</Text>
                  )}
                </Pressable>

                <View style={styles.switchRow}>
                  <Text style={styles.switchText}>Remembered your password? </Text>
                  <Pressable onPress={() => setView('login')}>
                    <Text style={styles.switchLink}>Login</Text>
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // VIEW 4 — Logged-In Profile & Provider Dashboard
  // ═══════════════════════════════════════════════════════════════════════════
  const handleAcceptRequest = (reqId: string) => {
    setIncomingRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: 'accepted' } : r))
    );
    Alert.alert('Accepted', 'Booking request accepted and added to your schedule.');
  };

  const handleRejectRequest = (reqId: string) => {
    setIncomingRequests((prev) => prev.filter((r) => r.id !== reqId));
    Alert.alert('Declined', 'Booking request was declined.');
  };

  const handleAddCustomService = async () => {
    if (servicePending.current) return;
    setServiceError('');
    if (!newSrvTitle.trim() || !newSrvPrice.trim()) {
      setServiceError('Enter a service name and price.');
      Alert.alert('Required', 'Please enter service title and price');
      return;
    }
    if (profile?.account_type === 'Service Provider' && isConfigured) {
      if (!/^\d+(\.\d{1,2})?$/.test(newSrvPrice.trim()) || Number(newSrvPrice) > 99999999.99) {
        setServiceError('Enter a price in PHP, for example 550 or 550.50.'); return;
      }
      if (!providerDetail?.service_category_id) { setServiceError('Complete your business category first.'); return; }
      servicePending.current = true; setSavingService(true);
      try {
        const { data, error } = await supabase.from('services').insert({ provider_id: profile.id,
          title: newSrvTitle.trim(), price: Number(newSrvPrice), category_id: providerDetail.service_category_id,
          availability_status: 'available' }).select('id,title,price').single();
        if (error) throw error;
        setLiveServices(current => ({ owner: profile.id, items: [...(current.owner === profile.id ? current.items : []),
          { id: data.id, title: data.title, price: `PHP ${Number(data.price).toFixed(2)}` }] }));
        setNewSrvTitle(''); setNewSrvPrice(''); setShowAddServiceModal(false);
      } catch (err) { setServiceError(err instanceof Error ? err.message : 'Could not publish this service. Check your connection and try again.'); }
      finally { servicePending.current = false; setSavingService(false); }
      return;
    }
    setCustomServices((prev) => [
      ...prev,
      { id: `s-${Date.now()}`, title: newSrvTitle.trim(), price: newSrvPrice.trim() },
    ]);
    setNewSrvTitle('');
    setNewSrvPrice('');
    setShowAddServiceModal(false);
    Alert.alert('Service Added', 'Your new service is now visible to customers.');
  };

  const handleUploadAvatar = async () => {
    const uri = await pickImageFromDevice();
    if (!uri) return;
    setIsUploadingAvatar(true);
    const res = await uploadImageToSupabase(uri, 'avatars', profile?.id || 'user');
    setIsUploadingAvatar(false);

    if (res.error || !res.url) {
      Alert.alert('Upload Failed', res.error || 'Could not upload profile picture.');
      return;
    }

    const updateRes = await updateProfile({ avatar_url: res.url });
    if (updateRes.error) {
      Alert.alert('Save Failed', updateRes.error);
    } else {
      Alert.alert('Updated', 'Your profile picture has been updated.');
    }
  };

  const handleSaveProfile = async () => {
    const parts = editName.trim().split(' ');
    const firstName = parts[0] || 'User';
    const lastName = parts.slice(1).join(' ') || '';

    if (profile) {
      const { error } = await updateProfile({
        first_name: firstName,
        last_name: lastName,
        phone: editPhone.trim() || null,
      });
      if (error) {
        Alert.alert('Update Failed', error);
        return;
      }
    }
    setShowEditProfileModal(false);
    Alert.alert('Profile Saved', 'Your contact information was updated successfully.');
  };

  const isProviderMode = (profile?.account_type ?? activeAccountType) === 'Service Provider';

  const menuItems = [
    {
      icon: Calendar,
      label: 'My Bookings',
      action: () => router.push('/bookings'),
    },
    {
      icon: Heart,
      label: 'Favorite Professionals',
      action: () => setShowFavoritesModal(true),
    },
    {
      icon: User,
      label: 'Personal Information',
      action: () => setShowEditProfileModal(true),
    },
    {
      icon: Settings,
      label: 'Settings',
      action: () => setShowSettingsModal(true),
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      action: () => setShowSupportModal(true),
    },
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.profileHeader}>
          {/* Avatar with upload trigger */}
          <Pressable
            onPress={handleUploadAvatar}
            style={{ position: 'relative', marginBottom: 10 }}
            accessibilityLabel="Change profile picture"
          >
            <UserAvatar
              url={profile?.avatar_url}
              initials={user?.initials ?? '?'}
              name={editName}
              size={84}
              backgroundColor={user?.avatarColor ?? FixNearColors.primary}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                backgroundColor: FixNearColors.primary,
                width: 28,
                height: 28,
                borderRadius: 14,
                justifyContent: 'center',
                alignItems: 'center',
                borderWidth: 2,
                borderColor: FixNearColors.white,
              }}
            >
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color={FixNearColors.white} />
              ) : (
                <Camera size={14} color={FixNearColors.white} />
              )}
            </View>
          </Pressable>

          <Text style={styles.profileName}>{editName}</Text>
          <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
          <Text style={styles.profilePhone}>{editPhone}</Text>

          {/* Account type & Role switch pill */}
          <View style={styles.badgeRow}>
            <Pressable
              onPress={() =>
                setActiveAccountType((prev) =>
                  prev === 'Customer' ? 'Service Provider' : 'Customer'
                )
              }
              style={[
                styles.badgeContainer,
                { backgroundColor: isProviderMode ? '#EFF6FF' : '#F1F5F9' },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: isProviderMode ? FixNearColors.primary : FixNearColors.darkNavy },
                ]}
              >
                Role: {profile?.account_type ?? activeAccountType}{profile ? '' : ' (Tap to Switch)'}
              </Text>
            </Pressable>

            <View style={[styles.badgeContainer, { backgroundColor: isConfigured ? '#ECFDF5' : '#FEF3C7' }]}>
              <Text style={[styles.badgeText, { color: isConfigured ? '#059669' : '#D97706' }]}>
                {isConfigured ? '● Supabase Connected' : '○ Local Demo'}
              </Text>
            </View>
          </View>

          {/* Edit Profile & Remove Photo Buttons */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => setShowEditProfileModal(true)}
              style={({ pressed }) => [styles.editProfileBtn, pressed && styles.pressed]}
              accessibilityLabel="Edit Profile"
            >
              <Text style={styles.editProfileText}>Edit Profile</Text>
            </Pressable>

            {profile?.avatar_url ? (
              <Pressable
                onPress={handleRemoveAvatar}
                style={({ pressed }) => [
                  styles.editProfileBtn,
                  { borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Remove profile picture"
              >
                <Text style={[styles.editProfileText, { color: '#DC2626' }]}>
                  Remove Photo
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Authorized Admin Dashboard Shortcut */}
          {profile?.account_type === 'Administrator' && (
            <Pressable
              onPress={() => router.push('/admin')}
              style={({ pressed }) => [
                styles.editProfileBtn,
                {
                  marginTop: 8,
                  backgroundColor: FixNearColors.darkNavy,
                  borderColor: FixNearColors.darkNavy,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                },
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Open Admin Dashboard"
            >
              <Shield size={14} color={FixNearColors.white} />
              <Text style={[styles.editProfileText, { color: FixNearColors.white }]}>
                Open Admin Dashboard
              </Text>
            </Pressable>
          )}
        </View>

        {/* ─────────────────────────────────────────────────────────────
            PROVIDER DASHBOARD (Displayed when role is Service Provider)
            ───────────────────────────────────────────────────────────── */}
        {isProviderMode && (
          <View style={styles.providerDashboardBox}>
            <View style={styles.dashboardHeader}>
              <View>
                <Text style={styles.dashTitle}>Provider Dashboard</Text>
                <Text style={styles.dashSub}>Manage jobs, availability & earnings</Text>
              </View>
              {/* Availability Toggle */}
              <Pressable
                onPress={() => setProviderAvailable((prev) => !prev)}
                style={[
                  styles.availToggleBtn,
                  providerAvailable ? styles.availToggleNow : styles.availToggleBusy,
                ]}
              >
                <View
                  style={[
                    styles.availDot,
                    {
                      backgroundColor: providerAvailable
                        ? FixNearColors.successGreen
                        : '#DC2626',
                    },
                  ]}
                />
                <Text style={styles.availToggleText}>
                  {providerAvailable ? 'Available Now' : 'Busy'}
                </Text>
              </Pressable>
            </View>

            {/* Metrics Overview Grid */}
            <View style={styles.metricsGrid}>
              <View style={styles.metricCard}>
                <Text style={styles.metricVal}>24</Text>
                <Text style={styles.metricLabel}>Total Requests</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={[styles.metricVal, { color: '#D97706' }]}>3</Text>
                <Text style={styles.metricLabel}>Pending</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={[styles.metricVal, { color: FixNearColors.successGreen }]}>19</Text>
                <Text style={styles.metricLabel}>Completed</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={[styles.metricVal, { color: FixNearColors.primary }]}>$3,420</Text>
                <Text style={styles.metricLabel}>Earnings (Mo)</Text>
              </View>
            </View>

            {/* Incoming Requests Manager */}
            <View style={styles.dashSection}>
              <Text style={styles.dashSectionHeading}>
                Incoming Service Requests ({incomingRequests.length})
              </Text>
              {incomingRequests.length === 0 ? (
                <Text style={styles.emptyNote}>No pending requests right now.</Text>
              ) : (
                incomingRequests.map((req) => (
                  <View key={req.id} style={styles.incomingReqCard}>
                    <View style={styles.incomingTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.incomingCustomer}>{req.customer}</Text>
                        <Text style={styles.incomingService}>{req.service}</Text>
                        <Text style={styles.incomingMeta}>
                          {req.time} • {req.address}
                        </Text>
                      </View>
                      <Text style={styles.incomingPrice}>{req.price}</Text>
                    </View>

                    {req.status === 'accepted' ? (
                      <View style={styles.acceptedPill}>
                        <CheckCircle size={14} color={FixNearColors.successGreen} />
                        <Text style={styles.acceptedPillText}>Accepted • In Schedule</Text>
                      </View>
                    ) : (
                      <View style={styles.reqActionRow}>
                        <Pressable
                          onPress={() => handleRejectRequest(req.id)}
                          style={styles.declineReqBtn}
                        >
                          <Text style={styles.declineReqText}>Decline</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => handleAcceptRequest(req.id)}
                          style={styles.acceptReqBtn}
                        >
                          <Text style={styles.acceptReqText}>Accept Booking</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>

            {/* Manage Services & Pricing */}
            <View style={styles.dashSection}>
              <View style={styles.dashSectionHeaderRow}>
                <Text style={styles.dashSectionHeading}>My Published Services</Text>
                <Pressable
                  onPress={() => setShowAddServiceModal(true)}
                  style={styles.addServiceSmallBtn}
                >
                  <Text style={styles.addServiceSmallText}>+ Add Service</Text>
                </Pressable>
              </View>

              <View style={styles.servicesManageList}>
                {displayedServices.map((srv) => (
                  <View key={srv.id} style={styles.serviceManageRow}>
                    <Text style={styles.srvManageTitle}>{srv.title}</Text>
                    <Text style={styles.srvManagePrice}>{srv.price}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ─────────────────────────────────────────────────────────────
            CUSTOMER MENU
            ───────────────────────────────────────────────────────────── */}
        {profileError ? <View style={{ gap: 8 }}>
          <Text accessibilityRole="alert" style={styles.errorText}>{profileError}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => void refreshProfile()}><Text style={styles.primaryBtnText}>Retry profile setup</Text></Pressable>
        </View> : null}
        <PreferredLocationSettings />
        <View style={styles.menuCard}>
          {menuItems.map((item, idx) => {
            const IconComponent = item.icon;
            const isLast = idx === menuItems.length - 1;
            return (
              <Pressable
                key={item.label}
                style={({ pressed }) => [
                  styles.menuItem,
                  !isLast && styles.menuItemBorder,
                  pressed && styles.pressed,
                ]}
                onPress={item.action}
                accessibilityLabel={item.label}
              >
                <View style={styles.menuIconWrap}>
                  <IconComponent size={20} color={FixNearColors.primary} strokeWidth={2} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <ChevronRight size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
              </Pressable>
            );
          })}
        </View>

        {/* Logout */}
        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
          onPress={handleLogout}
          accessibilityLabel="Log Out"
        >
          <LogOut size={18} color="#DC2626" strokeWidth={2} />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditProfileModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <Pressable onPress={() => setShowEditProfileModal(false)}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.textInputFull}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter full name"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.textInputFull}
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
              />
            </View>

            <Pressable onPress={handleSaveProfile} style={styles.saveProfileBtn}>
              <Text style={styles.saveProfileText}>Save Changes</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Favorites Modal */}
      <Modal
        visible={showFavoritesModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFavoritesModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Saved Professionals</Text>
              <Pressable onPress={() => setShowFavoritesModal(false)}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              {['Marcus Vance • Master HVAC & Plumbing', 'David Chen • Motorcycle Specialist', 'Carlos Mendez • Kitchen Plumbing Pro'].map(
                (fav, i) => (
                  <View key={i} style={styles.favItemRow}>
                    <Heart size={16} color="#EF4444" fill="#EF4444" />
                    <Text style={styles.favItemText} numberOfLines={1}>
                      {fav}
                    </Text>
                    <Pressable
                      onPress={() => {
                        setShowFavoritesModal(false);
                        router.push({
                          pathname: '/providers/[id]',
                          params: { id: `p-${i + 1}` },
                        });
                      }}
                      style={styles.favViewBtn}
                    >
                      <Text style={styles.favViewText}>View</Text>
                    </Pressable>
                  </View>
                )
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>App Settings</Text>
              <Pressable onPress={() => setShowSettingsModal(false)}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <Pressable style={styles.settingsRow} accessibilityRole="button" onPress={() => {
              setShowSettingsModal(false); preferredLocation.open();
            }}>
              <Text style={styles.settingsText}>Preferred Location</Text>
              <Text style={styles.settingsSub}>{areaLabel(preferredLocation.preferences.selected)}</Text>
            </Pressable>

            <View style={styles.settingsRow}>
              <Text style={styles.settingsText}>Push Notifications</Text>
              <Text style={styles.settingsSub}>Enabled (Booking alerts & chat)</Text>
            </View>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsText}>Language</Text>
              <Text style={styles.settingsSub}>English (US)</Text>
            </View>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsText}>App Version</Text>
              <Text style={styles.settingsSub}>FixNear v1.0.0 (Expo SDK 58)</Text>
            </View>

            <View style={[styles.inputGroup, { marginTop: 6 }]}>
              <Text style={styles.inputLabel}>Change Password</Text>
              <TextInput
                style={styles.textInputFull}
                value={newPasswordInput}
                onChangeText={setNewPasswordInput}
                placeholder="New password (min 6 characters)"
                secureTextEntry
                autoCapitalize="none"
              />
              <Pressable
                onPress={handleChangePassword}
                disabled={isUpdatingPassword}
                style={[styles.saveProfileBtn, { marginTop: 8 }]}
              >
                <Text style={styles.saveProfileText}>
                  {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Help & Support Modal */}
      <Modal
        visible={showSupportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSupportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Help & Support</Text>
              <Pressable onPress={() => setShowSupportModal(false)}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <Text style={styles.supportDesc}>
              Need assistance with a booking or account? Our support team is here to help 24/7.
            </Text>

            <View style={styles.supportItem}>
              <Text style={styles.supportItemLabel}>Email Support</Text>
              <Text style={styles.supportItemVal}>support@fixnear.com</Text>
            </View>

            <View style={styles.supportItem}>
              <Text style={styles.supportItemLabel}>Hotline</Text>
              <Text style={styles.supportItemVal}>+1 (800) 555-FIXN (3496)</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Service Modal */}
      <Modal
        visible={showAddServiceModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddServiceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Service</Text>
              <Pressable onPress={() => setShowAddServiceModal(false)}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Service Name *</Text>
              <TextInput
                style={styles.textInputFull}
                value={newSrvTitle}
                onChangeText={setNewSrvTitle}
                placeholder="e.g. Brake Pad Replacement"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Price / Rate *</Text>
              <TextInput
                style={styles.textInputFull}
                value={newSrvPrice}
                onChangeText={setNewSrvPrice}
                placeholder={profile ? 'Price in PHP, e.g. 550.00' : 'e.g. $55 or $60/hr'}
              />
            </View>

            {serviceError ? <Text accessibilityRole="alert" style={styles.errorText}>{serviceError}</Text> : null}
            <Pressable onPress={() => void handleAddCustomService()} disabled={savingService} style={styles.saveProfileBtn}>
              {savingService ? <ActivityIndicator color="white" /> : <Text style={styles.saveProfileText}>Publish Service</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>

      <BottomNavigation />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },

  // ── Landing ──
  landingContainer: {
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 28,
    paddingTop: 48,
    alignItems: 'center',
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: FixNearColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: FixNearColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  brandName: {
    fontSize: 28,
    fontWeight: '800',
    color: FixNearColors.primary,
    marginBottom: 24,
  },
  landingHeading: {
    fontSize: 22,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    textAlign: 'center',
    marginBottom: 12,
  },
  landingDesc: {
    fontSize: 15,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 36,
  },
  landingButtons: {
    width: '100%',
    gap: 12,
    alignItems: 'center',
  },

  // ── Shared buttons ──
  primaryBtn: {
    backgroundColor: FixNearColors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    minHeight: 50,
  },
  primaryBtnText: {
    color: FixNearColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: FixNearColors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  outlineBtnText: {
    color: FixNearColors.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  guestLink: {
    marginTop: 4,
    paddingVertical: 6,
  },
  guestText: {
    color: FixNearColors.secondaryText,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.75,
  },

  // ── Form shared ──
  backBtn: {
    marginLeft: 16,
    padding: 8,
    alignSelf: 'flex-start',
  },
  formContainer: {
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    marginBottom: 6,
  },
  formSubtitle: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    marginBottom: 28,
  },

  // ── Input ──
  inputGroup: {
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  inputRowError: {
    borderColor: '#DC2626',
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: FixNearColors.darkNavy,
    padding: 0,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },

  // ── Account type selector ──
  selectorLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
    marginBottom: 8,
  },
  accountTypeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  accountTypeBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: FixNearColors.border,
    backgroundColor: FixNearColors.white,
  },
  accountTypeBtnActive: {
    borderColor: FixNearColors.primary,
    backgroundColor: '#EFF6FF',
  },
  accountTypeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  accountTypeBtnTextActive: {
    color: FixNearColors.primary,
  },

  // ── Switch link ──
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  switchText: {
    color: FixNearColors.secondaryText,
    fontSize: 14,
  },
  switchLink: {
    color: FixNearColors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 12,
    paddingVertical: 4,
  },
  forgotText: {
    color: FixNearColors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  successBox: {
    alignItems: 'center',
    backgroundColor: FixNearColors.white,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    marginTop: 12,
    gap: 8,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  successDesc: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
  },

  // ── Profile ──
  profileHeader: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  avatarText: {
    color: FixNearColors.white,
    fontSize: 28,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    marginBottom: 4,
  },
  profilePhone: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  badgeContainer: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeText: {
    color: FixNearColors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  editProfileBtn: {
    borderWidth: 1.5,
    borderColor: FixNearColors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  editProfileText: {
    color: FixNearColors.primary,
    fontSize: 14,
    fontWeight: '700',
  },

  // ── Menu ──
  menuCard: {
    marginHorizontal: 16,
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: FixNearColors.darkNavy,
  },

  // ── Logout ──
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    backgroundColor: FixNearColors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    paddingVertical: 14,
    gap: 8,
  },
  logoutText: {
    color: '#DC2626',
    fontSize: 15,
    fontWeight: '700',
  },

  // ── Provider Dashboard Styles ──
  providerDashboardBox: {
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 16,
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: FixNearColors.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  dashTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  dashSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  availToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  availToggleNow: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  availToggleBusy: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  availDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  availToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  metricCard: {
    width: '48%',
    backgroundColor: FixNearColors.white,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 4,
  },
  metricVal: {
    fontSize: 22,
    fontWeight: '900',
    color: FixNearColors.darkNavy,
  },
  metricLabel: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  dashSection: {
    backgroundColor: FixNearColors.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 12,
  },
  dashSectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  dashSectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addServiceSmallBtn: {
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  addServiceSmallText: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  emptyNote: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    fontStyle: 'italic',
  },
  incomingReqCard: {
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: FixNearColors.background,
    gap: 10,
  },
  incomingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  incomingCustomer: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  incomingService: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.primary,
    marginTop: 2,
  },
  incomingMeta: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  incomingPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  acceptedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    padding: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  acceptedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.successGreen,
  },
  reqActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  declineReqBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  declineReqText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '700',
  },
  acceptReqBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: FixNearColors.successGreen,
  },
  acceptReqText: {
    fontSize: 12,
    color: FixNearColors.white,
    fontWeight: '700',
  },
  servicesManageList: {
    gap: 8,
  },
  serviceManageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  srvManageTitle: {
    fontSize: 13,
    color: FixNearColors.darkNavy,
    fontWeight: '600',
  },
  srvManagePrice: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.primary,
  },

  // ── Profile Modals ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: FixNearColors.white,
    borderRadius: 20,
    padding: 20,
    gap: 14,
    ...Platform.select({
      web: { boxShadow: '0 10px 30px rgba(0,0,0,0.15)' },
      default: { elevation: 6 },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    marginBottom: 4,
  },
  textInputFull: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: FixNearColors.darkNavy,
    backgroundColor: FixNearColors.background,
  },
  saveProfileBtn: {
    backgroundColor: FixNearColors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  saveProfileText: {
    color: FixNearColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  favItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  favItemText: {
    flex: 1,
    fontSize: 13,
    color: FixNearColors.darkNavy,
  },
  favViewBtn: {
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  favViewText: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  settingsRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  settingsText: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  settingsSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  supportDesc: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    lineHeight: 18,
  },
  supportItem: {
    backgroundColor: FixNearColors.background,
    padding: 12,
    borderRadius: 10,
    gap: 3,
  },
  supportItemLabel: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    fontWeight: '600',
  },
  supportItemVal: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
});
