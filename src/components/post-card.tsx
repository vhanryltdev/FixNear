// PostCard component for professional activity feed

import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import { Heart, MessageSquare, User } from 'lucide-react-native';
import { FixNearColors } from '@/constants/theme';
import { ProfessionalPost } from '@/types/post';
import { ServiceProvider } from '@/types/provider';

interface PostCardProps {
  post: ProfessionalPost;
  provider: ServiceProvider;
  onViewProfile?: (provider: ServiceProvider) => void;
}

export function PostCard({ post, provider, onViewProfile }: PostCardProps) {
  const [liked, setLiked] = useState(false);
  const toggleLike = () => setLiked((prev) => !prev);

  return (
    <View style={styles.card}>
      {/* Header with provider avatar and name */}
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: provider.avatarColor }]}>
          <Text style={styles.avatarText}>{provider.initials}</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.providerName}>{provider.name}</Text>
          <Text style={styles.providerSpecialization}>{provider.specialization}</Text>
        </View>
      </View>

      {/* Post image */}
      <Image source={{ uri: post.imageUrl }} style={styles.image} />

      {/* Title and description */}
      <View style={styles.content}>
        <Text style={styles.title}>{post.title}</Text>
        <Text style={styles.description}>{post.description}</Text>
      </View>

      {/* Footer actions */}
      <View style={styles.footer}>
        <Pressable onPress={toggleLike} style={styles.actionBtn} accessibilityLabel="Like post">
          <Heart size={18} color={liked ? FixNearColors.primary : FixNearColors.secondaryText} strokeWidth={2} />
          <Text style={styles.actionText}>{liked ? 'Liked' : 'Like'}</Text>
        </Pressable>
        <Pressable onPress={() => {}} style={styles.actionBtn} accessibilityLabel="Comment on post">
          <MessageSquare size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
          <Text style={styles.actionText}>Comment</Text>
        </Pressable>
        {onViewProfile && (
          <Pressable onPress={() => onViewProfile(provider)} style={styles.actionBtn} accessibilityLabel="View profile">
            <User size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
            <Text style={styles.actionText}>Profile</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: FixNearColors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: FixNearColors.white,
    fontWeight: '700',
    fontSize: 16,
  },
  headerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  providerSpecialization: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  image: {
    width: '100%',
    height: 180,
    backgroundColor: FixNearColors.background,
  },
  content: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
});

