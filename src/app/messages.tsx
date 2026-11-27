import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import {
  Search,
  ArrowLeft,
  Send,
  Image as ImageIcon,
  X,
  Check,
  CheckCheck,
  AlertCircle,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { BottomNavigation } from '@/components/bottom-navigation';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { pickImageFromDevice, uploadImageToSupabase } from '@/lib/storage';
import {
  MOCK_CONVERSATIONS,
  Conversation,
  ChatMessage,
} from '@/constants/mock-conversations';

export type { Conversation, ChatMessage };

interface ExtendedChatMessage extends ChatMessage {
  imageUrl?: string;
  isRead?: boolean;
}

interface ExtendedConversation extends Omit<Conversation, 'messages'> {
  avatarUrl?: string;
  messages: ExtendedChatMessage[];
}

function formatTime(isoOrNow?: string): string {
  const date = isoOrNow ? new Date(isoOrNow) : new Date();
  if (Number.isNaN(date.getTime())) return 'Now';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

interface ConversationItemProps {
  conv: ExtendedConversation;
  onPress: () => void;
}

function ConversationItem({ conv, onPress }: ConversationItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.convItem, pressed && styles.convItemPressed]}
    >
      <UserAvatar
        url={conv.avatarUrl}
        initials={conv.initials}
        name={conv.name}
        size={50}
        backgroundColor={conv.avatarColor}
      />
      <View style={styles.convInfo}>
        <View style={styles.convRow}>
          <Text style={styles.convName} numberOfLines={1}>
            {conv.name}
          </Text>
          <Text style={styles.convTimestamp}>{conv.timestamp}</Text>
        </View>
        <Text style={styles.convSpecialization} numberOfLines={1}>
          {conv.specialization}
        </Text>
        <View style={styles.convRow}>
          <Text style={styles.convLastMsg} numberOfLines={1}>
            {conv.lastMessage}
          </Text>
          {(conv.unreadCount ?? 0) > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{conv.unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

function MessageBubble({ msg }: { msg: ExtendedChatMessage }) {
  return (
    <View
      style={[
        styles.bubbleWrapper,
        msg.fromMe ? styles.bubbleWrapperRight : styles.bubbleWrapperLeft,
      ]}
    >
      <View style={[styles.bubble, msg.fromMe ? styles.bubbleMe : styles.bubbleThem]}>
        {msg.imageUrl ? (
          <Image
            source={{ uri: msg.imageUrl }}
            style={styles.attachmentImage}
            resizeMode="cover"
          />
        ) : null}
        {msg.text ? (
          <Text
            style={[
              styles.bubbleText,
              msg.fromMe ? styles.bubbleTextMe : styles.bubbleTextThem,
            ]}
          >
            {msg.text}
          </Text>
        ) : null}
      </View>
      <View style={styles.bubbleMetaRow}>
        <Text
          style={[
            styles.bubbleTime,
            msg.fromMe ? styles.bubbleTimeRight : styles.bubbleTimeLeft,
          ]}
        >
          {msg.time}
        </Text>
        {msg.fromMe &&
          (msg.isRead ? (
            <CheckCheck size={13} color={FixNearColors.primary} />
          ) : (
            <Check size={13} color={FixNearColors.secondaryText} />
          ))}
      </View>
    </View>
  );
}

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const { user, isConfigured } = useAuth();
  const { providerId, providerName } = useLocalSearchParams<{
    providerId?: string;
    providerName?: string;
  }>();

  const initialMatch = providerId
    ? (MOCK_CONVERSATIONS as ExtendedConversation[]).find(
        (c) =>
          c.id === providerId ||
          c.providerId === providerId ||
          c.name.toLowerCase() === (providerName || '').toLowerCase()
      )
    : undefined;

  const initialCreated: ExtendedConversation | null =
    providerId && !initialMatch
      ? {
          id: providerId,
          providerId,
          name: providerName || 'Service Specialist',
          avatarColor: FixNearColors.primary,
          initials: (providerName || 'SP')
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
          specialization: 'Verified FixNear Professional',
          lastMessage: 'Hello! How can I assist you with your repair today?',
          timestamp: 'Just now',
          unread: false,
          isOnline: false,
          messages: [
            {
              id: 'init-1',
              text: 'Hello! How can I assist you with your repair today?',
              fromMe: false,
              time: formatTime(),
            },
          ],
        }
      : null;

  const [conversations, setConversations] = useState<ExtendedConversation[]>(() =>
    initialCreated
      ? [initialCreated, ...(MOCK_CONVERSATIONS as ExtendedConversation[])]
      : (MOCK_CONVERSATIONS as ExtendedConversation[])
  );
  const [selectedConversation, setSelectedConversation] =
    useState<ExtendedConversation | null>(() => initialMatch ?? initialCreated);
  const [searchQuery, setSearchQuery] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [pendingImageUri, setPendingImageUri] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingInbox, setIsLoadingInbox] = useState(false);
  const [dbNotice, setDbNotice] = useState<string | null>(null);

  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView>>(null);

  // Load live Supabase conversations when authenticated & configured
  useEffect(() => {
    if (!isConfigured || !user?.id) return;
    let cancelled = false;

    const run = async () => {
      try {
        const { data, error } = await supabase
          .from('conversations')
          .select('id, customer_id, provider_id, last_message, last_message_time')
          .or(`customer_id.eq.${user.id},provider_id.eq.${user.id}`)
          .order('last_message_time', { ascending: false });

        if (cancelled) return;
        if (error) {
          setDbNotice(error.message);
          return;
        }

        if (data && data.length > 0) {
          const mapped: ExtendedConversation[] = data.map((row: any) => {
            const otherId = row.customer_id === user.id ? row.provider_id : row.customer_id;
            return {
              id: row.id,
              providerId: otherId,
              name: 'FixNear User',
              specialization: row.customer_id === user.id ? 'Service Provider' : 'Customer',
              lastMessage: row.last_message || 'Start a conversation',
              timestamp: formatTime(row.last_message_time),
              unread: false,
              unreadCount: 0,
              isOnline: false,
              avatarColor: FixNearColors.primary,
              initials: 'FN',
              messages: [],
            };
          });
          setConversations(mapped);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setDbNotice(err instanceof Error ? err.message : 'Unable to load conversations');
        }
      } finally {
        if (!cancelled) setIsLoadingInbox(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isConfigured, user]);

  // Subscribe to Supabase Realtime messages for the active conversation
  const activeConvId = selectedConversation?.id;
  useEffect(() => {
    if (!isConfigured || !user?.id || !activeConvId) return;

    // Fetch existing messages for this conversation
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, text, is_read, created_at')
        .eq('conversation_id', activeConvId)
        .order('created_at', { ascending: true });

      if (!error && data) {
        const mappedMsgs: ExtendedChatMessage[] = data.map((m: any) => ({
          id: m.id,
          text: m.text,
          fromMe: m.sender_id === user.id,
          time: formatTime(m.created_at),
          isRead: Boolean(m.is_read),
        }));
        setSelectedConversation((prev) =>
          prev && prev.id === activeConvId ? { ...prev, messages: mappedMsgs } : prev
        );
      }
    };

    fetchMessages();

    // Mark unread incoming messages as read
    supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', activeConvId)
      .neq('sender_id', user.id)
      .then(() => {});

    // Realtime subscription with cleanup
    const channel = supabase
      .channel(`messages:${activeConvId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeConvId}`,
        },
        (payload) => {
          const row: any = payload.new;
          const incoming: ExtendedChatMessage = {
            id: row.id,
            text: row.text,
            fromMe: row.sender_id === user.id,
            time: formatTime(row.created_at),
            isRead: Boolean(row.is_read),
          };
          setSelectedConversation((prev) => {
            if (!prev || prev.id !== activeConvId) return prev;
            if (prev.messages.some((m) => m.id === incoming.id)) return prev;
            return { ...prev, messages: [...prev.messages, incoming] };
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeConvId, isConfigured, user?.id]);

  const filteredConversations = conversations.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openConversation = (conv: ExtendedConversation) => {
    const updated = conversations.map((c) =>
      c.id === conv.id ? { ...c, unread: false, unreadCount: 0 } : c
    );
    setConversations(updated);
    const updatedConv = updated.find((c) => c.id === conv.id) ?? conv;
    setSelectedConversation(updatedConv);
  };

  const handlePickAttachment = async () => {
    const uri = await pickImageFromDevice();
    if (uri) {
      setPendingImageUri(uri);
    } else {
      Alert.alert('Attachment', 'Media library permission is required to attach images.');
    }
  };

  const sendMessage = async () => {
    if (isSending || !selectedConversation) return;
    if (!messageInput.trim() && !pendingImageUri) return;

    setIsSending(true);
    const textToSend = messageInput.trim();
    let uploadedImageUrl: string | undefined;

    try {
      if (pendingImageUri) {
        const res = await uploadImageToSupabase(pendingImageUri, 'portfolio', 'chat');
        if (res.error) {
          Alert.alert('Upload Failed', res.error);
          setIsSending(false);
          return;
        }
        uploadedImageUrl = res.url ?? undefined;
      }

      const newMsg: ExtendedChatMessage = {
        id: `msg-${Date.now()}`,
        text: textToSend,
        imageUrl: uploadedImageUrl,
        fromMe: true,
        time: formatTime(),
        isRead: false,
      };

      // Persist to Supabase when configured and authenticated
      if (isConfigured && user?.id) {
        const { error: sendErr } = await supabase.from('messages').insert([
          {
            conversation_id: selectedConversation.id,
            sender_id: user.id,
            text: textToSend || (uploadedImageUrl ? '[Image attachment]' : ''),
          },
        ]);

        if (sendErr) {
          // Still show local optimistic message if conversation is a demo ID, or warn on real DB error
          console.warn('[FixNear Chat] Supabase insert notice:', sendErr.message);
        } else {
          await supabase
            .from('conversations')
            .update({
              last_message: textToSend || 'Sent an image',
              last_message_time: new Date().toISOString(),
            })
            .eq('id', selectedConversation.id);
        }
      }

      const updatedConvs = conversations.map((c) => {
        if (c.id === selectedConversation.id) {
          return {
            ...c,
            messages: [...c.messages, newMsg],
            lastMessage: textToSend || 'Sent an image',
            timestamp: 'Just now',
          };
        }
        return c;
      });
      setConversations(updatedConvs);
      const updatedSelected =
        updatedConvs.find((c) => c.id === selectedConversation.id) ?? selectedConversation;
      setSelectedConversation(updatedSelected);
      setMessageInput('');
      setPendingImageUri(null);

      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } finally {
      setIsSending(false);
    }
  };

  // -------------------------------------------------------------------------
  // Chat Screen View
  // -------------------------------------------------------------------------
  if (selectedConversation !== null) {
    return (
      <KeyboardAvoidingView
        style={[styles.screen, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Chat Header */}
        <View style={styles.chatHeader}>
          <Pressable
            onPress={() => setSelectedConversation(null)}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
            hitSlop={8}
            accessibilityLabel="Back to conversations"
          >
            <ArrowLeft size={22} color={FixNearColors.darkNavy} strokeWidth={2.2} />
          </Pressable>
          <UserAvatar
            url={selectedConversation.avatarUrl}
            initials={selectedConversation.initials}
            name={selectedConversation.name}
            size={40}
            backgroundColor={selectedConversation.avatarColor}
          />
          <View style={styles.chatHeaderInfo}>
            <Text style={styles.chatHeaderName} numberOfLines={1}>
              {selectedConversation.name}
            </Text>
            <Text style={styles.chatHeaderSub} numberOfLines={1}>
              {selectedConversation.specialization}
            </Text>
          </View>
        </View>

        {/* Messages ScrollView */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.chatMessagesArea}
          contentContainerStyle={styles.chatMessagesContent}
          onContentSizeChange={() =>
            scrollViewRef.current?.scrollToEnd({ animated: false })
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.dateSeparator}>
            <Text style={styles.dateSeparatorText}>Today</Text>
          </View>
          {selectedConversation.messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}
        </ScrollView>

        {/* Attachment Preview Bar */}
        {pendingImageUri && (
          <View style={styles.attachmentPreviewBar}>
            <Image source={{ uri: pendingImageUri }} style={styles.attachmentThumb} />
            <Text style={styles.attachmentPreviewLabel}>Image ready to send</Text>
            <Pressable
              onPress={() => setPendingImageUri(null)}
              style={styles.attachmentRemoveBtn}
            >
              <X size={16} color={FixNearColors.darkNavy} />
            </Pressable>
          </View>
        )}

        {/* Input Bar */}
        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable
            onPress={handlePickAttachment}
            style={({ pressed }) => [styles.attachBtn, pressed && { opacity: 0.7 }]}
            accessibilityLabel="Attach image"
          >
            <ImageIcon size={20} color={FixNearColors.primary} strokeWidth={2.2} />
          </Pressable>

          <TextInput
            value={messageInput}
            onChangeText={setMessageInput}
            placeholder="Type a message..."
            placeholderTextColor={FixNearColors.secondaryText}
            style={styles.chatInput}
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
          />

          <Pressable
            onPress={sendMessage}
            disabled={(!messageInput.trim() && !pendingImageUri) || isSending}
            style={({ pressed }) => [
              styles.sendBtn,
              (!messageInput.trim() && !pendingImageUri) || isSending
                ? styles.sendBtnDisabled
                : null,
              pressed && { opacity: 0.8 },
            ]}
            accessibilityLabel="Send message"
          >
            {isSending ? (
              <ActivityIndicator size="small" color={FixNearColors.white} />
            ) : (
              <Send size={18} color={FixNearColors.white} strokeWidth={2.2} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // -------------------------------------------------------------------------
  // Conversations List View
  // -------------------------------------------------------------------------
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Messages</Text>
        <View style={styles.searchBox}>
          <Search size={18} color={FixNearColors.secondaryText} strokeWidth={2} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search conversations..."
            placeholderTextColor={FixNearColors.secondaryText}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        {dbNotice && (
          <View style={styles.noticeRow}>
            <AlertCircle size={14} color="#B45309" />
            <Text style={styles.noticeText}>Offline/Demo chat mode ({dbNotice})</Text>
          </View>
        )}
      </View>

      {isLoadingInbox ? (
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={FixNearColors.primary} />
          <Text style={styles.emptySubtitle}>Loading conversations...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ConversationItem conv={item} onPress={() => openConversation(item)} />
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 12) + 84 },
          ]}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No conversations found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery
                  ? 'Try searching for a different name.'
                  : 'Your conversations with service providers will appear here.'}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <BottomNavigation />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  listHeader: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: FixNearColors.white,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    gap: 12,
  },
  listTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    letterSpacing: -0.5,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FixNearColors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: FixNearColors.darkNavy,
    padding: 0,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  noticeText: {
    fontSize: 11,
    color: '#92400E',
  },
  listContent: {
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    paddingTop: 4,
  },
  convItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: FixNearColors.white,
    gap: 14,
  },
  convItemPressed: {
    backgroundColor: FixNearColors.primaryMuted,
  },
  convInfo: {
    flex: 1,
    gap: 3,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  convName: {
    fontSize: 16,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
    flex: 1,
  },
  convTimestamp: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  convSpecialization: {
    fontSize: 12,
    color: FixNearColors.primary,
    fontWeight: '600',
  },
  convLastMsg: {
    fontSize: 14,
    color: FixNearColors.secondaryText,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: FixNearColors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: FixNearColors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  separator: {
    height: 1,
    backgroundColor: FixNearColors.border,
    marginLeft: 84,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
    gap: 8,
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
    lineHeight: 20,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: FixNearColors.white,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  chatHeaderInfo: {
    flex: 1,
    gap: 1,
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  chatHeaderSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    fontWeight: '500',
  },
  chatMessagesArea: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  chatMessagesContent: {
    padding: 16,
    gap: 12,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  dateSeparator: {
    alignSelf: 'center',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 4,
  },
  dateSeparatorText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  bubbleWrapper: {
    maxWidth: '78%',
    gap: 4,
  },
  bubbleWrapperRight: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubbleWrapperLeft: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    gap: 6,
  },
  bubbleMe: {
    backgroundColor: FixNearColors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    backgroundColor: FixNearColors.white,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderBottomLeftRadius: 4,
  },
  attachmentImage: {
    width: 190,
    height: 140,
    borderRadius: 10,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 21,
  },
  bubbleTextMe: {
    color: FixNearColors.white,
  },
  bubbleTextThem: {
    color: FixNearColors.darkNavy,
  },
  bubbleMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bubbleTime: {
    fontSize: 11,
    color: FixNearColors.secondaryText,
  },
  bubbleTimeRight: {
    marginRight: 2,
  },
  bubbleTimeLeft: {
    marginLeft: 4,
  },
  attachmentPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: FixNearColors.white,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  attachmentThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  attachmentPreviewLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: FixNearColors.darkNavy,
  },
  attachmentRemoveBtn: {
    padding: 6,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: FixNearColors.white,
    borderTopWidth: 1,
    borderTopColor: FixNearColors.border,
    gap: 10,
  },
  attachBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: FixNearColors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatInput: {
    flex: 1,
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: FixNearColors.darkNavy,
    maxHeight: 110,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: FixNearColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: FixNearColors.border,
  },
});
