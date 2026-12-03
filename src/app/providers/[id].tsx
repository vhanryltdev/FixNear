import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Star,
  MapPin,
  Briefcase,
  ShieldCheck,
  Heart,
  MessageSquare,
  CalendarCheck,
  Share2,
  Clock,
  CheckCircle,
  Eye,
  Plus,
  Trash2,
  X,
  Upload,
  Sparkles,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { MOCK_PROVIDERS } from '@/constants/mock-data';
import { MOCK_POSTS } from '@/constants/mock-posts';
import { ServiceProvider } from '@/types/provider';
import { ProfessionalPost } from '@/types/post';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { SERVICE_PHOTOS } from '@/constants/service-images';
import { PublicProviderProfile } from '@/components/public-provider-profile';

// Provider detailed services list
interface ProviderServiceItem {
  id: string;
  title: string;
  description: string;
  price: string;
  duration: string;
}

export default function ProviderProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id || '')
    ? <PublicProviderProfile id={id} /> : <LegacyProviderProfileScreen />;
}

function LegacyProviderProfileScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isConfigured } = useAuth();

  // Find provider by ID, fallback to first provider if not found
  const provider: ServiceProvider = useMemo(() => {
    const found = MOCK_PROVIDERS.find((p) => p.id === id);
    return (
      found || {
        id: id || 'p-1',
        name: 'Marcus Vance',
        category: 'home',
        specialization: 'Master HVAC & Plumbing Specialist',
        rating: 4.9,
        reviewCount: 184,
        completedJobs: 215,
        location: 'Downtown, Metro',
        distance: '1.8 miles away',
        hourlyRate: '$65/hr',
        availability: 'Available Now',
        initials: 'MV',
        verified: true,
        avatarColor: '#2563EB',
        bio: 'Over 12 years of hands-on experience in residential repairs, plumbing networks, heating and cooling installations. Licensed, insured, and committed to high quality craftsmanship on every project.',
      }
    );
  }, [id]);

  // Provider's specific services
  const providerServices: ProviderServiceItem[] = useMemo(() => {
    return [
      {
        id: 'srv-1',
        title: 'Diagnostic Inspection & Estimate',
        description: 'Comprehensive system inspection, leak testing, and transparent repair estimate.',
        price: '$45',
        duration: '30 - 45 mins',
      },
      {
        id: 'srv-2',
        title: 'Standard Repair & Part Replacement',
        description: 'Fixing common malfunctions, replacing faulty valves, switches, or worn components.',
        price: provider.hourlyRate,
        duration: '1 - 2 hrs',
      },
      {
        id: 'srv-3',
        title: 'Full Overhaul & Preventative Tune-Up',
        description: 'Deep clean, component optimization, pressure test, and full safety verification.',
        price: '$120',
        duration: '2 - 3 hrs',
      },
    ];
  }, [provider]);

  // Portfolio posts for this provider
  const [posts, setPosts] = useState<ProfessionalPost[]>(() => {
    const matched = MOCK_POSTS.filter((p) => p.providerId === provider.id);
    return matched.length > 0 ? matched : [MOCK_POSTS[0], MOCK_POSTS[1]];
  });

  // Active tab in profile
  const [activeTab, setActiveTab] = useState<'about' | 'portfolio' | 'reviews'>('about');

  // Favorites state
  const [isFavorite, setIsFavorite] = useState(false);

  // Selected post for viewing in full modal
  const [selectedPost, setSelectedPost] = useState<ProfessionalPost | null>(null);

  // Modal for creating a new portfolio post (provider feature)
  const [showAddPostModal, setShowAddPostModal] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostDesc, setNewPostDesc] = useState('');
  const newPostCategory = provider.category;

  // Booking Flow State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3>(1);
  const [selectedService, setSelectedService] = useState<ProviderServiceItem>(providerServices[0]);
  const [problemDescription, setProblemDescription] = useState('');
  const [serviceLocation, setServiceLocation] = useState('742 Evergreen Terrace, Downtown');
  const [selectedDate, setSelectedDate] = useState('Tomorrow, 10:00 AM');
  const [bookingSubmitted, setBookingSubmitted] = useState(false);

  const toggleFavorite = () => {
    setIsFavorite((prev) => !prev);
  };

  const handleSendMessage = () => {
    router.push({
      pathname: '/messages',
      params: { providerId: provider.id, providerName: provider.name },
    });
  };

  const handleShare = () => {
    Alert.alert('Share Profile', `FixNear link for ${provider.name} copied to clipboard!`);
  };

  const handleCreatePost = () => {
    if (!newPostTitle.trim()) {
      Alert.alert('Required', 'Please enter a project title');
      return;
    }
    const newPost: ProfessionalPost = {
      id: `post-${Date.now()}`,
      providerId: provider.id,
      title: newPostTitle.trim(),
      description: newPostDesc.trim() || 'Successfully completed repair work with precision.',
      imageUrl: SERVICE_PHOTOS.acRepair,
      date: 'Just now',
      providerName: provider.name,
      providerInitials: provider.initials,
      providerAvatarColor: provider.avatarColor,
      category: newPostCategory,
      likeCount: 1,
      commentCount: 0,
    };
    setPosts([newPost, ...posts]);
    setNewPostTitle('');
    setNewPostDesc('');
    setShowAddPostModal(false);
    Alert.alert('Success', 'Your project has been published to your portfolio!');
  };

  const handleDeletePost = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (selectedPost?.id === postId) {
      setSelectedPost(null);
    }
    Alert.alert('Deleted', 'Project removed from portfolio.');
  };

  const handleCompleteBooking = async () => {
    if (isConfigured && user?.id) {
      const numericPrice = parseInt(selectedService.price.replace(/[^0-9]/g, ''), 10) || 50;
      const { error } = await supabase.from('bookings').insert([
        {
          customer_id: user.id,
          provider_id: provider.id,
          booking_date: selectedDate.split(',')[0] || 'Tomorrow',
          booking_time: selectedDate.split(',')[1]?.trim() || '10:00 AM',
          service_location: serviceLocation.trim() || 'Customer Address',
          problem_description: problemDescription.trim() || selectedService.title,
          status: 'pending',
          total_price: numericPrice,
          notes: selectedService.title,
        },
      ]);
      if (error) {
        console.warn('[FixNear Booking] Supabase insert notice:', error.message);
      }
    }

    setBookingSubmitted(true);
    setTimeout(() => {
      setShowBookingModal(false);
      setBookingSubmitted(false);
      setBookingStep(1);
      router.push('/bookings');
    }, 1500);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 85,
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.centerWrapper}>
          {/* Top Navigation Bar */}
          <View style={styles.topNav}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
              <ArrowLeft size={22} color={FixNearColors.darkNavy} strokeWidth={2.4} />
            </Pressable>

            <View style={styles.navRightActions}>
              <Pressable
                onPress={handleShare}
                style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
                <Share2 size={19} color={FixNearColors.darkNavy} />
              </Pressable>

              <Pressable
                onPress={toggleFavorite}
                style={({ pressed }) => [
                  styles.iconBtn,
                  isFavorite && styles.favoriteBtnActive,
                  pressed && styles.pressed,
                ]}>
                <Heart
                  size={19}
                  color={isFavorite ? '#EF4444' : FixNearColors.darkNavy}
                  fill={isFavorite ? '#EF4444' : 'transparent'}
                />
              </Pressable>
            </View>
          </View>

          {/* Profile Header Card */}
          <View style={styles.headerCard}>
            <View style={styles.avatarRow}>
              {/* Avatar with Photo & Verified badge */}
              <View style={styles.avatarWrapper}>
                <UserAvatar
                  url={provider.avatarUrl}
                  initials={provider.initials}
                  name={provider.name}
                  size={72}
                  backgroundColor={provider.avatarColor}
                />
                {provider.verified && (
                  <View style={styles.verifiedBadgeIcon}>
                    <ShieldCheck size={14} color={FixNearColors.white} strokeWidth={3} />
                  </View>
                )}
              </View>

              <View style={styles.titleCol}>
                <View style={styles.nameBadgeRow}>
                  <Text style={styles.nameText}>{provider.name}</Text>
                  {provider.verified && (
                    <View style={styles.verifiedTextBadge}>
                      <Text style={styles.verifiedText}>Verified</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.specialtyText}>{provider.specialization}</Text>
                <View style={styles.locationMeta}>
                  <MapPin size={13} color={FixNearColors.secondaryText} />
                  <Text style={styles.locationMetaText}>
                    {provider.location} • {provider.distance}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick Stats Grid */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <View style={styles.statIconRow}>
                  <Star size={16} color={FixNearColors.starYellow} fill={FixNearColors.starYellow} />
                  <Text style={styles.statBoldText}>{provider.rating.toFixed(1)}</Text>
                </View>
                <Text style={styles.statLabel}>{provider.reviewCount} reviews</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statBox}>
                <View style={styles.statIconRow}>
                  <Briefcase size={15} color={FixNearColors.primary} strokeWidth={2.4} />
                  <Text style={styles.statBoldText}>{provider.completedJobs}+</Text>
                </View>
                <Text style={styles.statLabel}>Jobs done</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statBox}>
                <View style={styles.statIconRow}>
                  <Clock size={15} color={FixNearColors.successGreen} strokeWidth={2.4} />
                  <Text style={styles.statBoldText}>{provider.hourlyRate}</Text>
                </View>
                <Text style={styles.statLabel}>{provider.availability}</Text>
              </View>
            </View>

            {/* Main Action Buttons */}
            <View style={styles.actionButtonsRow}>
              <Pressable
                onPress={() => setShowBookingModal(true)}
                style={({ pressed }) => [styles.requestServiceBtn, pressed && styles.pressed]}>
                <CalendarCheck size={18} color={FixNearColors.white} strokeWidth={2.4} />
                <Text style={styles.requestServiceText}>Request Service</Text>
              </Pressable>

              <Pressable
                onPress={handleSendMessage}
                style={({ pressed }) => [styles.messageBtn, pressed && styles.pressed]}>
                <MessageSquare size={18} color={FixNearColors.primary} strokeWidth={2.4} />
                <Text style={styles.messageBtnText}>Message</Text>
              </Pressable>
            </View>
          </View>

          {/* Navigation Tabs (About / Portfolio / Reviews) */}
          <View style={styles.tabBar}>
            <Pressable
              onPress={() => setActiveTab('about')}
              style={[styles.tabItem, activeTab === 'about' && styles.tabItemActive]}>
              <Text
                style={[styles.tabItemText, activeTab === 'about' && styles.tabItemTextActive]}>
                Services & About
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('portfolio')}
              style={[styles.tabItem, activeTab === 'portfolio' && styles.tabItemActive]}>
              <Text
                style={[styles.tabItemText, activeTab === 'portfolio' && styles.tabItemTextActive]}>
                Portfolio ({posts.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('reviews')}
              style={[styles.tabItem, activeTab === 'reviews' && styles.tabItemActive]}>
              <Text
                style={[styles.tabItemText, activeTab === 'reviews' && styles.tabItemTextActive]}>
                Reviews ({provider.reviewCount})
              </Text>
            </Pressable>
          </View>

          {/* TAB 1: About & Services */}
          {activeTab === 'about' && (
            <View style={styles.tabContentCol}>
              {/* Bio Section */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>About the Professional</Text>
                <Text style={styles.bioText}>{provider.bio}</Text>
                <View style={styles.experiencePill}>
                  <Sparkles size={14} color={FixNearColors.primary} />
                  <Text style={styles.experienceText}>8+ Years Certified Trade Experience</Text>
                </View>
              </View>

              {/* Services & Pricing Section */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Services & Pricing</Text>
                <View style={styles.servicesList}>
                  {providerServices.map((srv) => (
                    <View key={srv.id} style={styles.serviceItemCard}>
                      <View style={styles.serviceItemTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.srvTitle}>{srv.title}</Text>
                          <Text style={styles.srvDesc}>{srv.description}</Text>
                        </View>
                        <Text style={styles.srvPrice}>{srv.price}</Text>
                      </View>
                      <View style={styles.serviceItemBottom}>
                        <View style={styles.durationBadge}>
                          <Clock size={11} color={FixNearColors.secondaryText} />
                          <Text style={styles.durationBadgeText}>{srv.duration}</Text>
                        </View>
                        <Pressable
                          onPress={() => {
                            setSelectedService(srv);
                            setShowBookingModal(true);
                          }}
                          style={({ pressed }) => [
                            styles.bookServicePill,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.bookServicePillText}>Select & Book</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* TAB 2: Portfolio Gallery */}
          {activeTab === 'portfolio' && (
            <View style={styles.tabContentCol}>
              <View style={styles.portfolioHeaderRow}>
                <View>
                  <Text style={styles.sectionHeading}>Completed Work Gallery</Text>
                  <Text style={styles.portfolioSub}>
                    Verified photo logs of completed client jobs
                  </Text>
                </View>
                <Pressable
                  onPress={() => setShowAddPostModal(true)}
                  style={({ pressed }) => [styles.addPostBtn, pressed && styles.pressed]}>
                  <Plus size={15} color={FixNearColors.white} strokeWidth={2.4} />
                  <Text style={styles.addPostBtnText}>Add Project</Text>
                </Pressable>
              </View>

              <View style={styles.portfolioGrid}>
                {posts.map((post) => (
                  <Pressable
                    key={post.id}
                    onPress={() => setSelectedPost(post)}
                    style={({ pressed }) => [styles.portfolioCard, pressed && styles.pressed]}>
                    <View style={styles.portfolioImageBox}>
                      <ImageWithFallback
                        source={{ uri: post.imageUrl }}
                        style={styles.portfolioImage}
                        resizeMode="cover"
                      />
                      <View style={styles.galleryBadge}>
                        <Eye size={12} color={FixNearColors.white} />
                        <Text style={styles.galleryBadgeText}>Open</Text>
                      </View>
                    </View>
                    <View style={styles.portfolioCardBody}>
                      <Text style={styles.portfolioTitle} numberOfLines={2}>
                        {post.title}
                      </Text>
                      <Text style={styles.portfolioDate}>{post.date}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* TAB 3: Reviews */}
          {activeTab === 'reviews' && (
            <View style={styles.tabContentCol}>
              <View style={styles.sectionCard}>
                <View style={styles.ratingOverview}>
                  <Text style={styles.bigRatingText}>{provider.rating.toFixed(1)}</Text>
                  <View style={{ gap: 2 }}>
                    <View style={{ flexDirection: 'row', gap: 2 }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          size={16}
                          color={FixNearColors.starYellow}
                          fill={FixNearColors.starYellow}
                        />
                      ))}
                    </View>
                    <Text style={styles.basedOnText}>
                      Based on {provider.reviewCount} verified client reviews
                    </Text>
                  </View>
                </View>

                {/* Review Items */}
                <View style={styles.reviewsList}>
                  <View style={styles.reviewItem}>
                    <View style={styles.reviewerTop}>
                      <View style={[styles.avatarMini, { backgroundColor: '#0D9488' }]}>
                        <Text style={styles.avatarMiniText}>JS</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reviewerName}>Jessica Smith</Text>
                        <Text style={styles.reviewDate}>2 days ago • Aircon Deep Cleaning</Text>
                      </View>
                      <View style={styles.starRowMini}>
                        <Star size={13} color={FixNearColors.starYellow} fill={FixNearColors.starYellow} />
                        <Text style={styles.starMiniText}>5.0</Text>
                      </View>
                    </View>
                    <Text style={styles.reviewComment}>
                      Arrived on time and diagnosed the issue right away. Extremely polite, clean, and tested the unit thoroughly before leaving. Highly recommend!
                    </Text>
                  </View>

                  <View style={styles.reviewItem}>
                    <View style={styles.reviewerTop}>
                      <View style={[styles.avatarMini, { backgroundColor: '#7C3AED' }]}>
                        <Text style={styles.avatarMiniText}>RL</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reviewerName}>Robert Lee</Text>
                        <Text style={styles.reviewDate}>1 week ago • Plumbing Leak Repair</Text>
                      </View>
                      <View style={styles.starRowMini}>
                        <Star size={13} color={FixNearColors.starYellow} fill={FixNearColors.starYellow} />
                        <Text style={styles.starMiniText}>5.0</Text>
                      </View>
                    </View>
                    <Text style={styles.reviewComment}>
                      Fixed our main water pipe leak within 45 minutes. Upfront pricing matched the quote exactly. Will hire again for any home issues!
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Bottom Booking Bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View>
          <Text style={styles.bottomPriceLabel}>Starting rate</Text>
          <Text style={styles.bottomPriceValue}>{provider.hourlyRate}</Text>
        </View>
        <Pressable
          onPress={() => setShowBookingModal(true)}
          style={({ pressed }) => [styles.bottomBookBtn, pressed && styles.pressed]}>
          <CalendarCheck size={18} color={FixNearColors.white} strokeWidth={2.4} />
          <Text style={styles.bottomBookBtnText}>Request Service</Text>
        </Pressable>
      </View>

      {/* MODAL 1: Project Full Gallery View */}
      <Modal
        visible={!!selectedPost}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPost(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedPost && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>{selectedPost.title}</Text>
                    <Text style={styles.modalSubtitle}>
                      {selectedPost.category?.toUpperCase()} • {selectedPost.date}
                    </Text>
                  </View>
                  <Pressable onPress={() => setSelectedPost(null)} style={styles.closeBtn}>
                    <X size={20} color={FixNearColors.darkNavy} />
                  </Pressable>
                </View>

                <View style={styles.modalImageBox}>
                  <ImageWithFallback
                    source={{ uri: selectedPost.imageUrl }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />
                </View>

                <ScrollView style={{ maxHeight: 110 }}>
                  <Text style={styles.modalDesc}>{selectedPost.description}</Text>
                </ScrollView>

                <View style={styles.modalFooterActions}>
                  <Pressable
                    onPress={() => handleDeletePost(selectedPost.id)}
                    style={styles.deletePostBtn}>
                    <Trash2 size={15} color="#DC2626" />
                    <Text style={styles.deletePostBtnText}>Delete Project</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setSelectedPost(null)}
                    style={styles.closeDoneBtn}>
                    <Text style={styles.closeDoneBtnText}>Done</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* MODAL 2: Add New Portfolio Project */}
      <Modal
        visible={showAddPostModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddPostModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Publish Completed Project</Text>
                <Text style={styles.modalSubtitle}>Showcase your work to attract more customers</Text>
              </View>
              <Pressable onPress={() => setShowAddPostModal(false)} style={styles.closeBtn}>
                <X size={20} color={FixNearColors.darkNavy} />
              </Pressable>
            </View>

            <View style={styles.inputCol}>
              <Text style={styles.inputLabel}>Project Title *</Text>
              <TextInput
                style={styles.inputField}
                placeholder="e.g. Master Bathroom Water Heater Install"
                placeholderTextColor={FixNearColors.secondaryText}
                value={newPostTitle}
                onChangeText={setNewPostTitle}
              />
            </View>

            <View style={styles.inputCol}>
              <Text style={styles.inputLabel}>Work Description</Text>
              <TextInput
                style={[styles.inputField, { height: 75, textAlignVertical: 'top' }]}
                multiline
                placeholder="Describe what parts were fixed or installed..."
                placeholderTextColor={FixNearColors.secondaryText}
                value={newPostDesc}
                onChangeText={setNewPostDesc}
              />
            </View>

            <View style={styles.photoUploadMock}>
              <Upload size={22} color={FixNearColors.primary} />
              <Text style={styles.photoUploadText}>Photo Attached (High Resolution)</Text>
            </View>

            <Pressable
              onPress={handleCreatePost}
              style={({ pressed }) => [styles.publishBtn, pressed && styles.pressed]}>
              <Text style={styles.publishBtnText}>Publish to Portfolio</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MODAL 3: 7-Step Service Request & Booking Wizard */}
      <Modal
        visible={showBookingModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBookingModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            {bookingSubmitted ? (
              <View style={styles.successState}>
                <CheckCircle size={56} color={FixNearColors.successGreen} strokeWidth={2.4} />
                <Text style={styles.successTitle}>Request Submitted!</Text>
                <Text style={styles.successSub}>
                  {provider.name} has been notified and will review your request shortly.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={styles.modalTitle}>Request Service</Text>
                    <Text style={styles.modalSubtitle}>
                      Step {bookingStep} of 3 • with {provider.name}
                    </Text>
                  </View>
                  <Pressable onPress={() => setShowBookingModal(false)} style={styles.closeBtn}>
                    <X size={20} color={FixNearColors.darkNavy} />
                  </Pressable>
                </View>

                {/* Step 1: Select Service & Describe Problem */}
                {bookingStep === 1 && (
                  <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                    <View style={styles.stepCol}>
                      <Text style={styles.inputLabel}>1. Select Service Package</Text>
                      {providerServices.map((srv) => {
                        const isSelected = selectedService.id === srv.id;
                        return (
                          <Pressable
                            key={srv.id}
                            onPress={() => setSelectedService(srv)}
                            style={[
                              styles.serviceSelectCard,
                              isSelected && styles.serviceSelectCardActive,
                            ]}>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.srvSelTitle,
                                  isSelected && styles.srvSelTitleActive,
                                ]}>
                                {srv.title}
                              </Text>
                              <Text style={styles.srvSelDesc}>{srv.description}</Text>
                            </View>
                            <Text style={styles.srvSelPrice}>{srv.price}</Text>
                          </Pressable>
                        );
                      })}

                      <Text style={[styles.inputLabel, { marginTop: 10 }]}>
                        2. Describe the Problem *
                      </Text>
                      <TextInput
                        style={[styles.inputField, { height: 75, textAlignVertical: 'top' }]}
                        multiline
                        placeholder="Please describe what needs repair or maintenance..."
                        placeholderTextColor={FixNearColors.secondaryText}
                        value={problemDescription}
                        onChangeText={setProblemDescription}
                      />
                    </View>
                  </ScrollView>
                )}

                {/* Step 2: Location, Date & Time */}
                {bookingStep === 2 && (
                  <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                    <View style={styles.stepCol}>
                      <Text style={styles.inputLabel}>3. Service Address</Text>
                      <TextInput
                        style={styles.inputField}
                        value={serviceLocation}
                        onChangeText={setServiceLocation}
                        placeholder="Enter house, street, city..."
                        placeholderTextColor={FixNearColors.secondaryText}
                      />

                      <Text style={[styles.inputLabel, { marginTop: 10 }]}>
                        4. Preferred Schedule Time
                      </Text>
                      {[
                        'Tomorrow, 9:00 AM - 11:00 AM',
                        'Tomorrow, 2:00 PM - 4:00 PM',
                        'In 2 Days, 10:00 AM - 12:00 PM',
                        'Weekend Slot, 1:00 PM - 3:00 PM',
                      ].map((slot) => {
                        const isSel = selectedDate === slot;
                        return (
                          <Pressable
                            key={slot}
                            onPress={() => setSelectedDate(slot)}
                            style={[styles.slotPill, isSel && styles.slotPillActive]}>
                            <Clock
                              size={15}
                              color={isSel ? FixNearColors.primary : FixNearColors.secondaryText}
                            />
                            <Text
                              style={[styles.slotText, isSel && styles.slotTextActive]}>
                              {slot}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                )}

                {/* Step 3: Review & Confirm */}
                {bookingStep === 3 && (
                  <View style={styles.stepCol}>
                    <View style={styles.reviewSummaryBox}>
                      <Text style={styles.reviewSummaryTitle}>Request Summary</Text>

                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>Provider</Text>
                        <Text style={styles.summaryVal}>{provider.name}</Text>
                      </View>

                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>Service</Text>
                        <Text style={styles.summaryVal}>{selectedService.title}</Text>
                      </View>

                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>Estimate</Text>
                        <Text style={styles.summaryValHighlight}>{selectedService.price}</Text>
                      </View>

                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>Time</Text>
                        <Text style={styles.summaryVal}>{selectedDate}</Text>
                      </View>

                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>Address</Text>
                        <Text style={styles.summaryVal} numberOfLines={1}>
                          {serviceLocation}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.termsNote}>
                      By submitting, you agree to connect directly with {provider.name}. Payment is settled after service completion.
                    </Text>
                  </View>
                )}

                {/* Wizard Buttons */}
                <View style={styles.wizardNavRow}>
                  {bookingStep > 1 && (
                    <Pressable
                      onPress={() => setBookingStep((s) => (s - 1) as any)}
                      style={styles.wizardBackBtn}>
                      <Text style={styles.wizardBackBtnText}>Back</Text>
                    </Pressable>
                  )}

                  {bookingStep < 3 ? (
                    <Pressable
                      onPress={() => setBookingStep((s) => (s + 1) as any)}
                      style={styles.wizardNextBtn}>
                      <Text style={styles.wizardNextBtnText}>Continue</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={handleCompleteBooking}
                      style={styles.wizardConfirmBtn}>
                      <CheckCircle size={18} color={FixNearColors.white} />
                      <Text style={styles.wizardConfirmBtnText}>Submit Request</Text>
                    </Pressable>
                  )}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 16,
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteBtnActive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  navRightActions: {
    flexDirection: 'row',
    gap: 8,
  },
  pressed: {
    opacity: 0.8,
  },
  headerCard: {
    backgroundColor: FixNearColors.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
    width: 72,
    height: 72,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatarText: {
    color: FixNearColors.white,
    fontSize: 22,
    fontWeight: '800',
  },
  verifiedBadgeIcon: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: FixNearColors.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: FixNearColors.white,
  },
  titleCol: {
    flex: 1,
    gap: 3,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nameText: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  verifiedTextBadge: {
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  specialtyText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  locationMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationMetaText: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: FixNearColors.background,
    borderRadius: 14,
    paddingVertical: 12,
  },
  statBox: {
    alignItems: 'center',
    gap: 3,
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statBoldText: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  statLabel: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: FixNearColors.border,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  requestServiceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: FixNearColors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: FixNearColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  requestServiceText: {
    color: FixNearColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  messageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  messageBtnText: {
    color: FixNearColors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: FixNearColors.white,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabItemActive: {
    backgroundColor: FixNearColors.primaryMuted,
  },
  tabItemText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  tabItemTextActive: {
    color: FixNearColors.primary,
    fontWeight: '800',
  },
  tabContentCol: {
    gap: 16,
  },
  sectionCard: {
    backgroundColor: FixNearColors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 12,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  bioText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
  },
  experiencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: FixNearColors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  experienceText: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  servicesList: {
    gap: 10,
  },
  serviceItemCard: {
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 14,
    padding: 12,
    gap: 8,
    backgroundColor: FixNearColors.background,
  },
  serviceItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  srvTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  srvDesc: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    marginTop: 2,
    lineHeight: 16,
  },
  srvPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.primary,
  },
  serviceItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  durationBadgeText: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
  },
  bookServicePill: {
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
  },
  bookServicePillText: {
    color: FixNearColors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  // Portfolio
  portfolioHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  portfolioSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  addPostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  addPostBtnText: {
    color: FixNearColors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  portfolioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  portfolioCard: {
    width: '48%',
    backgroundColor: FixNearColors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  portfolioImageBox: {
    width: '100%',
    height: 110,
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  portfolioImage: {
    width: '100%',
    height: '100%',
  },
  galleryBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  galleryBadgeText: {
    color: FixNearColors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  portfolioCardBody: {
    padding: 8,
    gap: 2,
  },
  portfolioTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    height: 32,
  },
  portfolioDate: {
    fontSize: 10,
    color: FixNearColors.secondaryText,
  },
  // Reviews
  ratingOverview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  bigRatingText: {
    fontSize: 34,
    fontWeight: '900',
    color: FixNearColors.darkNavy,
  },
  basedOnText: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  reviewsList: {
    gap: 14,
  },
  reviewItem: {
    gap: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
  },
  reviewerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarMini: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarMiniText: {
    color: FixNearColors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  reviewerName: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  reviewDate: {
    fontSize: 10,
    color: FixNearColors.secondaryText,
  },
  starRowMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  starMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  reviewComment: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: FixNearColors.white,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 8,
  },
  bottomPriceLabel: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
  },
  bottomPriceValue: {
    fontSize: 18,
    fontWeight: '900',
    color: FixNearColors.primary,
  },
  bottomBookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bottomBookBtnText: {
    color: FixNearColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalContent: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: FixNearColors.white,
    borderRadius: 20,
    padding: 20,
    gap: 14,
    ...Platform.select({
      web: { boxShadow: '0 12px 35px rgba(0,0,0,0.18)' },
      default: { elevation: 6 },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  modalSubtitle: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  modalImageBox: {
    width: '100%',
    height: 200,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalDesc: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
  },
  modalFooterActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  deletePostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  deletePostBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  closeDoneBtn: {
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
  },
  closeDoneBtnText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  // Add post inputs
  inputCol: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  inputField: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: FixNearColors.darkNavy,
    backgroundColor: FixNearColors.background,
  },
  photoUploadMock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: FixNearColors.primaryMuted,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: FixNearColors.primary,
  },
  photoUploadText: {
    fontSize: 12,
    color: FixNearColors.primary,
    fontWeight: '600',
  },
  publishBtn: {
    backgroundColor: FixNearColors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  publishBtnText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  // Booking Wizard
  stepCol: {
    gap: 10,
  },
  serviceSelectCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    backgroundColor: FixNearColors.background,
    gap: 8,
  },
  serviceSelectCardActive: {
    borderColor: FixNearColors.primary,
    backgroundColor: FixNearColors.primaryMuted,
  },
  srvSelTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  srvSelTitleActive: {
    color: FixNearColors.primary,
  },
  srvSelDesc: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  srvSelPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.primary,
  },
  slotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    backgroundColor: FixNearColors.background,
  },
  slotPillActive: {
    borderColor: FixNearColors.primary,
    backgroundColor: FixNearColors.primaryMuted,
  },
  slotText: {
    fontSize: 13,
    color: FixNearColors.darkNavy,
  },
  slotTextActive: {
    fontWeight: '700',
    color: FixNearColors.primary,
  },
  reviewSummaryBox: {
    backgroundColor: FixNearColors.background,
    borderRadius: 14,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  reviewSummaryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    marginBottom: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryKey: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
  },
  summaryValHighlight: {
    fontSize: 14,
    fontWeight: '800',
    color: FixNearColors.primary,
  },
  termsNote: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
    lineHeight: 16,
    textAlign: 'center',
  },
  wizardNavRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  wizardBackBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wizardBackBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
  },
  wizardNextBtn: {
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wizardNextBtnText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  wizardConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: FixNearColors.successGreen,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  wizardConfirmBtnText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  successState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    gap: 12,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  successSub: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 20,
  },
});
