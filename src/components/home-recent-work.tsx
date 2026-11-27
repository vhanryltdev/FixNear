import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Modal,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Eye, X, User, ChevronRight } from 'lucide-react-native';

import { FixNearColors } from '@/constants/theme';
import { MOCK_POSTS } from '@/constants/mock-posts';
import { ProfessionalPost } from '@/types/post';
import { ImageWithFallback } from '@/components/ui/ImageWithFallback';
import { UserAvatar } from '@/components/ui/UserAvatar';

interface HomeRecentWorkProps {
  onViewProject?: (post: ProfessionalPost) => void;
}

export function HomeRecentWork({ onViewProject }: HomeRecentWorkProps) {
  const [selectedPost, setSelectedPost] = useState<ProfessionalPost | null>(null);

  const handleOpenProject = (post: ProfessionalPost) => {
    if (onViewProject) {
      onViewProject(post);
    } else {
      setSelectedPost(post);
    }
  };

  const handleViewProviderProfile = (providerId: string) => {
    setSelectedPost(null);
    router.push({
      pathname: '/providers/[id]',
      params: { id: providerId },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Recent Work From Pros</Text>
          <Text style={styles.subtitle}>Verified before-and-after completed jobs</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}>
        {MOCK_POSTS.map((post) => (
          <Pressable
            key={post.id}
            onPress={() => handleOpenProject(post)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
            {/* Project Photo */}
            <View style={styles.imageBox}>
              <ImageWithFallback
                source={{ uri: post.imageUrl }}
                style={styles.image}
                resizeMode="cover"
              />
              <View style={styles.viewBadge}>
                <Eye size={12} color={FixNearColors.white} />
                <Text style={styles.viewBadgeText}>Inspect</Text>
              </View>
            </View>

            {/* Content Details */}
            <View style={styles.content}>
              <Text style={styles.projectTitle} numberOfLines={2}>
                {post.title}
              </Text>

              {/* Provider Info Row */}
              <View style={styles.providerRow}>
                <UserAvatar
                  url={post.providerAvatarUrl}
                  initials={post.providerInitials}
                  name={post.providerName}
                  size={28}
                  backgroundColor={post.providerAvatarColor || FixNearColors.primary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.providerName} numberOfLines={1}>
                    {post.providerName}
                  </Text>
                  <Text style={styles.dateText}>{post.date}</Text>
                </View>
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Project Detail Gallery Modal */}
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
                      Completed by {selectedPost.providerName} • {selectedPost.date}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedPost(null)}
                    style={styles.closeBtn}>
                    <X size={20} color={FixNearColors.darkNavy} />
                  </Pressable>
                </View>

                {/* Big Photo */}
                <View style={styles.modalImageBox}>
                  <ImageWithFallback
                    source={{ uri: selectedPost.imageUrl }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />
                </View>

                {/* Description */}
                <ScrollView style={{ maxHeight: 120 }}>
                  <Text style={styles.modalDesc}>{selectedPost.description}</Text>
                </ScrollView>

                {/* Actions */}
                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => handleViewProviderProfile(selectedPost.providerId)}
                    style={styles.modalProfileBtn}>
                    <User size={16} color={FixNearColors.white} />
                    <Text style={styles.modalProfileBtnText}>View Professional Profile</Text>
                    <ChevronRight size={16} color={FixNearColors.white} />
                  </Pressable>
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
  container: {
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  scrollList: {
    gap: 14,
    paddingRight: 4,
  },
  card: {
    width: 230,
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: FixNearColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  imageBox: {
    width: '100%',
    height: 130,
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  viewBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  viewBadgeText: {
    color: FixNearColors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    padding: 12,
    gap: 8,
  },
  projectTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    lineHeight: 18,
    height: 36,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  avatarMini: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarMiniText: {
    color: FixNearColors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  providerName: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
  },
  dateText: {
    fontSize: 10,
    color: FixNearColors.secondaryText,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: FixNearColors.white,
    borderRadius: 20,
    padding: 20,
    gap: 14,
    ...Platform.select({
      web: { boxShadow: '0 10px 35px rgba(0,0,0,0.2)' },
      default: { elevation: 6 },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalTitle: {
    fontSize: 16,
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
    height: 220,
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
  modalActions: {
    marginTop: 6,
  },
  modalProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: FixNearColors.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalProfileBtnText: {
    color: FixNearColors.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
