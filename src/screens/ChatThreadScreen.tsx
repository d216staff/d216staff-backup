import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, FlatList,
  KeyboardAvoidingView, Platform, Modal, ScrollView,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, GLASS } from '../lib/theme';
import { format, isToday, isYesterday } from 'date-fns';

const THREAD_COLORS = [
  '#727CFF', '#3b82f6', '#a855f7', '#22c55e',
  '#f97316', '#06b6d4', '#ec4899', '#eab308',
  '#ef4444', '#8B5CF6',
];

function getInitials(name: string) {
  return name?.split(' ').map(w => w?.[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function getMsgDate(item: any): Date {
  return new Date(item.created_date || item.created_at || 0);
}

function formatDateSeparator(d: Date): string {
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEEE, MMM d');
}

export default function ChatThreadScreen({ navigation, route }: any) {
  const { threadId, threadName, showMembers: initialShowMembers } = route.params || {};
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);

  const [message, setMessage] = useState('');
  const [membersModalVisible, setMembersModalVisible] = useState(!!initialShowMembers);
  const [addMemberSearch, setAddMemberSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // ── Fetch thread info ──────────────────────────────────
  const { data: thread } = useQuery({
    queryKey: ['thread', threadId],
    queryFn: () => base44.entities.MessageThread.get(threadId),
    enabled: !!threadId,
  });

  // ── Fetch messages ─────────────────────────────────────
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery({
    queryKey: ['thread-messages', threadId],
    queryFn: () => base44.entities.ChatMessage.filter({ thread_id: threadId }),
    refetchInterval: 5000,
    enabled: !!threadId,
  });

  // ── Fetch all members (for add member) ─────────────────
  const { data: allMembers = [] } = useQuery({
    queryKey: ['all-members-thread'],
    queryFn: () => base44.entities.Member.filter({}),
    enabled: membersModalVisible,
  });

  const sortedMessages = useMemo(() =>
    [...messages].sort((a: any, b: any) =>
      getMsgDate(a).getTime() - getMsgDate(b).getTime()
    ), [messages]);

  // Build display items: interleave date separators with messages
  const displayItems = useMemo(() => {
    const items: any[] = [];
    let lastDate: string | null = null;
    sortedMessages.forEach((msg: any) => {
      const d = getMsgDate(msg);
      const dateKey = format(d, 'yyyy-MM-dd');
      if (dateKey !== lastDate) {
        items.push({ _type: 'date-separator', _key: `sep-${dateKey}`, date: d });
        lastDate = dateKey;
      }
      items.push(msg);
    });
    return items;
  }, [sortedMessages]);

  const threadColor = thread?.color || COLORS.secondary;
  const isChannel = thread?.type === 'channel';
  const currentMembers = thread?.members || [];
  const currentMemberEmails = thread?.member_emails || [];

  const filteredAddMembers = useMemo(() => {
    const existing = new Set(currentMemberEmails);
    let pool = allMembers.filter((m: any) => !existing.has(m.email));
    if (addMemberSearch.trim()) {
      const q = addMemberSearch.toLowerCase();
      pool = pool.filter((m: any) =>
        (m.full_name || m.name || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q)
      );
    }
    return pool.slice(0, 20);
  }, [allMembers, addMemberSearch, currentMemberEmails]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchMessages();
    setRefreshing(false);
  }, [refetchMessages]);

  // ── Send message mutation ──────────────────────────────
  const sendMutation = useMutation({
    mutationFn: (text: string) =>
      base44.entities.ChatMessage.create({
        thread_id: threadId,
        message: text,
        user_name: user?.full_name || user?.email || 'Anon',
        user_email: user?.email,
      }),
    onSuccess: (_data, text) => {
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['thread-messages', threadId] });
      base44.entities.MessageThread.update(threadId, {
        last_message: text.substring(0, 100),
        last_message_at: new Date().toISOString(),
        last_message_by: user?.full_name || user?.email || 'Anon',
      }).then(() => queryClient.invalidateQueries({ queryKey: ['message-threads'] }));
    },
  });

  // ── Add member mutation ────────────────────────────────
  const addMemberMutation = useMutation({
    mutationFn: (member: any) => {
      const updatedMembers = [
        ...currentMembers,
        { email: member.email, name: member.full_name || member.name || member.email, avatar_url: member.avatar_url || null },
      ];
      const updatedEmails = [...currentMemberEmails, member.email];
      return base44.entities.MessageThread.update(threadId, {
        members: updatedMembers,
        member_emails: updatedEmails,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['thread', threadId] });
      queryClient.invalidateQueries({ queryKey: ['message-threads'] });
    },
  });

  // ── Remove member mutation ─────────────────────────────
  const removeMemberMutation = useMutation({
    mutationFn: (email: string) => {
      const updatedMembers = currentMembers.filter((m: any) => m.email !== email);
      const updatedEmails = currentMemberEmails.filter((e: string) => e !== email);
      return base44.entities.MessageThread.update(threadId, {
        members: updatedMembers,
        member_emails: updatedEmails,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['thread', threadId] });
      queryClient.invalidateQueries({ queryKey: ['message-threads'] });
    },
  });

  // Auto-scroll on new messages
  useEffect(() => {
    if (sortedMessages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
    }
  }, [sortedMessages.length]);

  // ── Render item (message or date separator) ────────────
  const renderItem = ({ item, index }: any) => {
    // Date separator
    if (item._type === 'date-separator') {
      return (
        <View style={{ alignItems: 'center', paddingVertical: SPACING.md }}>
          <View style={{
            backgroundColor: COLORS.cardBg, borderRadius: RADIUS.pill,
            paddingHorizontal: SPACING.md, paddingVertical: 5,
            borderWidth: 1, borderColor: COLORS.cardBorder,
          }}>
            <Text style={{ color: COLORS.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.3 }}>
              {formatDateSeparator(item.date)}
            </Text>
          </View>
        </View>
      );
    }

    const isMe = item.user_email === user?.email;
    const time = getMsgDate(item);

    // Check if previous *message* (skip separators) is from same sender for grouping
    const prevItems = displayItems.slice(0, displayItems.indexOf(item));
    const prevMsg = [...prevItems].reverse().find((p: any) => !p._type);
    const isGrouped = prevMsg && prevMsg.user_email === item.user_email && !isMe
      && (getMsgDate(item).getTime() - getMsgDate(prevMsg).getTime()) < 300000; // 5 min

    const showTail = (() => {
      const idx = displayItems.indexOf(item);
      const nextItems = displayItems.slice(idx + 1);
      const nextMsg = nextItems.find((p: any) => !p._type);
      return !nextMsg || nextMsg.user_email !== item.user_email || nextMsg._type
        || (getMsgDate(nextMsg).getTime() - getMsgDate(item).getTime()) >= 300000;
    })();

    return (
      <View style={{
        alignSelf: isMe ? 'flex-end' : 'flex-start',
        maxWidth: '80%',
        marginBottom: showTail ? SPACING.sm + 2 : 2,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 6,
      }}>
        {/* Avatar (only for other users, only on last in group) */}
        {!isMe && (
          <View style={{ width: 28, marginBottom: 2 }}>
            {showTail ? (
              <View style={{
                width: 28, height: 28, borderRadius: 14,
                backgroundColor: threadColor + '30',
                borderWidth: 1, borderColor: threadColor + '50',
                alignItems: 'center', justifyContent: 'center',
              }}>
                <Text style={{ color: COLORS.white, fontSize: 10, fontWeight: '700' }}>
                  {getInitials(item.user_name || 'U')}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        <View style={{ flex: 1 }}>
          {/* Sender name (only at start of group) */}
          {!isMe && !isGrouped && (
            <Text style={{ color: threadColor, fontSize: 11, fontWeight: '600', marginBottom: 3, marginLeft: 2 }}>
              {item.user_name}
            </Text>
          )}

          {/* Message bubble */}
          <View style={{
            alignSelf: isMe ? 'flex-end' : 'flex-start',
            backgroundColor: isMe ? COLORS.primary : 'rgba(50,16,252,0.12)',
            borderRadius: 18,
            borderBottomRightRadius: isMe && showTail ? 4 : 18,
            borderBottomLeftRadius: !isMe && showTail ? 4 : 18,
            borderWidth: isMe ? 0 : 1,
            borderColor: 'rgba(114,124,255,0.15)',
            paddingHorizontal: 14,
            paddingVertical: 9,
          }}>
            <Text style={{ color: COLORS.white, fontSize: 15, lineHeight: 21 }}>
              {item.message}
            </Text>
            {showTail && (
              <Text style={{
                color: isMe ? 'rgba(255,255,255,0.45)' : COLORS.textMuted,
                fontSize: 10, marginTop: 3,
                textAlign: isMe ? 'right' : 'left',
              }}>
                {format(time, 'h:mm a')}
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      {/* ── Header ───────────────────────────────────────── */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(114,124,255,0.12)',
        backgroundColor: COLORS.background,
        gap: SPACING.sm,
      }}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={8} style={{ padding: 4 }}>
          <Ionicons name="chevron-back" size={26} color={COLORS.white} />
        </TouchableOpacity>

        {/* Thread circle mini */}
        <View style={{
          width: 38, height: 38, borderRadius: 19,
          backgroundColor: threadColor + '20',
          borderWidth: 1.5, borderColor: threadColor + '50',
          alignItems: 'center', justifyContent: 'center',
        }}>
          {isChannel ? (
            <Text style={{ color: threadColor, fontSize: 17, fontWeight: '800' }}>#</Text>
          ) : (
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '700' }}>
              {getInitials(threadName || 'C')}
            </Text>
          )}
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 }} numberOfLines={1}>
            {isChannel ? `#${threadName}` : threadName}
          </Text>
          <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
            {isChannel ? 'Open channel' : `${currentMemberEmails.length} member${currentMemberEmails.length !== 1 ? 's' : ''}`}
          </Text>
        </View>

        {!isChannel && (
          <TouchableOpacity onPress={() => setMembersModalVisible(true)} hitSlop={8} style={{ padding: 4 }}>
            <Ionicons name="people-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Messages ─────────────────────────────────────── */}
      <FlatList
        ref={flatListRef}
        data={displayItems}
        keyExtractor={(item: any) => item._key || item.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.secondary} />
        }
        contentContainerStyle={{
          paddingHorizontal: SPACING.md,
          paddingTop: SPACING.sm,
          paddingBottom: SPACING.md,
          flexGrow: 1,
          justifyContent: displayItems.length === 0 ? 'center' : undefined,
        }}
        ListEmptyComponent={
          messagesLoading ? (
            <View style={{ alignItems: 'center', padding: SPACING.xl }}>
              <ActivityIndicator size="large" color={threadColor} />
              <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: SPACING.md }}>Loading messages...</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center', padding: SPACING.xl }}>
              <View style={{
                width: 88, height: 88, borderRadius: 44,
                backgroundColor: threadColor + '15',
                borderWidth: 2, borderColor: threadColor + '30',
                alignItems: 'center', justifyContent: 'center',
                marginBottom: SPACING.lg,
              }}>
                {isChannel ? (
                  <Ionicons name="chatbubbles-outline" size={36} color={threadColor} />
                ) : (
                  <Text style={{ color: threadColor, fontSize: 30, fontWeight: '800' }}>
                    {getInitials(threadName || 'C')}
                  </Text>
                )}
              </View>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 }}>
                {isChannel ? `#${threadName}` : threadName}
              </Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 14, marginTop: 6, textAlign: 'center', lineHeight: 20, maxWidth: 260 }}>
                {isChannel
                  ? 'This is the very beginning of the channel. Say hello!'
                  : 'Send the first message to start your conversation'}
              </Text>
            </View>
          )
        }
        onContentSizeChange={() => {
          if (displayItems.length > 0) flatListRef.current?.scrollToEnd({ animated: false });
        }}
      />

      {/* ── Input bar ────────────────────────────────────── */}
      {user ? (
        <View style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          paddingHorizontal: SPACING.md,
          paddingTop: SPACING.sm,
          paddingBottom: Math.max(insets.bottom, SPACING.md),
          borderTopWidth: 1,
          borderTopColor: 'rgba(114,124,255,0.12)',
          backgroundColor: COLORS.background,
          gap: SPACING.sm,
        }}>
          <View style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'flex-end',
            backgroundColor: 'rgba(50,16,252,0.15)',
            borderWidth: 1,
            borderColor: 'rgba(114,124,255,0.2)',
            borderRadius: 22,
            paddingHorizontal: 14,
            paddingVertical: Platform.OS === 'ios' ? 8 : 4,
          }}>
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder={`Message ${isChannel ? '#' + threadName : threadName}...`}
              placeholderTextColor={COLORS.textMuted}
              style={{
                flex: 1,
                color: COLORS.white,
                fontSize: 15,
                maxHeight: 100,
                lineHeight: 20,
                paddingTop: 0,
                paddingBottom: 0,
              }}
              multiline
            />
          </View>
          <TouchableOpacity
            onPress={() => { if (message.trim()) sendMutation.mutate(message.trim()); }}
            disabled={!message.trim() || sendMutation.isPending}
            activeOpacity={0.7}
            style={{
              backgroundColor: message.trim() ? COLORS.primary : 'rgba(50,16,252,0.25)',
              borderRadius: 20,
              width: 40, height: 40,
              alignItems: 'center', justifyContent: 'center',
              marginBottom: Platform.OS === 'ios' ? 0 : 2,
            }}
          >
            <Ionicons name="arrow-up" size={20} color={COLORS.white} style={{ marginLeft: 1 }} />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{
          padding: SPACING.lg,
          paddingBottom: Math.max(insets.bottom, SPACING.lg),
          borderTopWidth: 1,
          borderTopColor: 'rgba(114,124,255,0.12)',
          backgroundColor: COLORS.background,
          alignItems: 'center',
        }}>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>Sign in to send messages</Text>
        </View>
      )}

      {/* ── Members Modal ────────────────────────────────── */}
      <Modal visible={membersModalVisible} animationType="slide" transparent={false} onRequestClose={() => setMembersModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: COLORS.background }}>
          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingTop: insets.top + SPACING.sm, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md,
            borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder,
          }}>
            <TouchableOpacity onPress={() => setMembersModalVisible(false)}>
              <Ionicons name="close" size={26} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700' }}>Members</Text>
            <View style={{ width: 26 }} />
          </View>

          <ScrollView style={{ flex: 1, padding: SPACING.lg }}>
            {/* Current members */}
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>
              Current Members ({currentMembers.length})
            </Text>
            {currentMembers.map((m: any, i: number) => (
              <View key={m.email || i} style={{
                flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                paddingVertical: SPACING.sm + 2, paddingHorizontal: SPACING.md, borderRadius: RADIUS.md,
                marginBottom: 2,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                  <View style={{
                    width: 36, height: 36, borderRadius: 18,
                    backgroundColor: THREAD_COLORS[i % THREAD_COLORS.length] + '40',
                    alignItems: 'center', justifyContent: 'center',
                    borderWidth: 1, borderColor: THREAD_COLORS[i % THREAD_COLORS.length] + '60',
                  }}>
                    <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '700' }}>
                      {getInitials(m.name || 'U')}
                    </Text>
                  </View>
                  <View>
                    <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '500' }}>{m.name}</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{m.email}</Text>
                  </View>
                </View>
                {m.email !== user?.email && (
                  <TouchableOpacity
                    onPress={() => removeMemberMutation.mutate(m.email)}
                    style={{ padding: 6 }}
                  >
                    <Ionicons name="close-circle" size={20} color={COLORS.error + '80'} />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            {/* Add members */}
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm, marginTop: SPACING.lg }}>
              Add People
            </Text>
            <TextInput
              value={addMemberSearch}
              onChangeText={setAddMemberSearch}
              placeholder="Search members..."
              placeholderTextColor={COLORS.textMuted}
              style={{
                backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.inputBorder,
                borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
                color: COLORS.white, fontSize: 14, marginBottom: SPACING.sm,
              }}
            />
            {filteredAddMembers.map((m: any) => (
              <TouchableOpacity
                key={m.id}
                onPress={() => addMemberMutation.mutate(m)}
                style={{
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  paddingVertical: SPACING.sm + 2, paddingHorizontal: SPACING.md, borderRadius: RADIUS.md,
                  marginBottom: 2,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                  <View style={{
                    width: 36, height: 36, borderRadius: 18,
                    backgroundColor: COLORS.cardBg, alignItems: 'center', justifyContent: 'center',
                    borderWidth: 1, borderColor: COLORS.cardBorder,
                  }}>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' }}>
                      {getInitials(m.full_name || m.name || 'U')}
                    </Text>
                  </View>
                  <View>
                    <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '500' }}>{m.full_name || m.name || 'Unknown'}</Text>
                    {m.membership_tier && <Text style={{ color: COLORS.textMuted, fontSize: 11, textTransform: 'capitalize' }}>{m.membership_tier} member</Text>}
                  </View>
                </View>
                <View style={{
                  backgroundColor: COLORS.primary + '20', borderRadius: RADIUS.pill,
                  paddingHorizontal: SPACING.sm, paddingVertical: 4,
                }}>
                  <Text style={{ color: COLORS.primary, fontSize: 12, fontWeight: '600' }}>Add</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
