import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  Modal, KeyboardAvoidingView, Platform, Dimensions,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, GLASS } from '../lib/theme';
import { formatDistanceToNow } from 'date-fns';

const { width: SCREEN_W } = Dimensions.get('window');

// ── Circle size presets ──────────────────────────────────────
const CIRCLE_SIZES = { sm: 72, md: 96, lg: 128 };

// ── Thread color palette ─────────────────────────────────────
const THREAD_COLORS = [
  '#727CFF', '#3b82f6', '#a855f7', '#22c55e',
  '#f97316', '#06b6d4', '#ec4899', '#eab308',
  '#ef4444', '#8B5CF6',
];

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function timeAgo(dateStr: string | null | undefined) {
  if (!dateStr) return '';
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: false })
      .replace('about ', '').replace('less than a minute', 'now')
      .replace(/ minutes?/, 'm').replace(/ hours?/, 'h').replace(/ days?/, 'd');
  } catch { return ''; }
}

// ══════════════════════════════════════════════════════════════
//  CIRCLE BUBBLE COMPONENT
// ══════════════════════════════════════════════════════════════
function ThreadCircle({ thread, onPress, onLongPress }: { thread: any; onPress: () => void; onLongPress: () => void }) {
  const size = CIRCLE_SIZES[thread.size as keyof typeof CIRCLE_SIZES] || CIRCLE_SIZES.md;
  const color = thread.color || COLORS.secondary;
  const memberCount = thread.member_emails?.length || 0;
  const isChannel = thread.type === 'channel';
  const isDM = thread.type === 'dm';
  const fontSize = size < 80 ? 10 : size < 110 ? 12 : 14;
  const iconSize = size < 80 ? 22 : size < 110 ? 28 : 34;

  return (
    <TouchableOpacity onPress={onPress} onLongPress={onLongPress} activeOpacity={0.75} style={{ alignItems: 'center', margin: SPACING.sm }}>
      {/* Outer glow ring */}
      <View style={{ width: size + 6, height: size + 6, borderRadius: (size + 6) / 2, borderWidth: 2, borderColor: color + '50', alignItems: 'center', justifyContent: 'center' }}>
        {/* Circle body */}
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '25', borderWidth: 1.5, borderColor: color + '60', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {isDM && thread.members?.length > 0 ? (
            <View style={{ width: size * 0.5, height: size * 0.5, borderRadius: size * 0.25, backgroundColor: color + '60', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: COLORS.white, fontSize: size * 0.22, fontWeight: '700' }}>{getInitials(thread.members[0]?.name || 'U')}</Text>
            </View>
          ) : isChannel ? (
            <Ionicons
              name={thread.icon === 'calendar' ? 'calendar-outline' : thread.icon === 'flask' ? 'flask-outline' : thread.icon === 'leaf' ? 'leaf-outline' : thread.icon === 'people' ? 'people-outline' : 'chatbubbles-outline'}
              size={iconSize} color={color}
            />
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', padding: 4, gap: 2 }}>
              {(thread.members || []).slice(0, 4).map((m: any, i: number) => (
                <View key={i} style={{ width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14, backgroundColor: THREAD_COLORS[(i + 3) % THREAD_COLORS.length] + '50', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' }}>
                  <Text style={{ color: COLORS.white, fontSize: size * 0.1, fontWeight: '700' }}>{getInitials(m.name || 'U')}</Text>
                </View>
              ))}
              {memberCount > 4 && (
                <View style={{ width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: COLORS.textMuted, fontSize: size * 0.1, fontWeight: '700' }}>+{memberCount - 4}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Label */}
      <Text style={{ color: COLORS.white, fontSize, fontWeight: '600', marginTop: 4, maxWidth: size + 16, textAlign: 'center' }} numberOfLines={1}>
        {isChannel ? `#${thread.name}` : thread.name}
      </Text>
      {thread.last_message && (
        <Text style={{ color: COLORS.textMuted, fontSize: 9, maxWidth: size + 16, textAlign: 'center', marginTop: 1 }} numberOfLines={1}>
          {timeAgo(thread.last_message_at)}
        </Text>
      )}

      {/* Unread badge */}
      {(thread.unread_count || 0) > 0 && (
        <View style={{ position: 'absolute', top: 0, right: 0, backgroundColor: COLORS.error, borderRadius: 10, minWidth: 20, height: 20, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: COLORS.white, fontSize: 10, fontWeight: '700' }}>{thread.unread_count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ══════════════════════════════════════════════════════════════
//  MAIN COMMUNITY SCREEN
// ══════════════════════════════════════════════════════════════
export default function CommunityScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [threadOptionsVisible, setThreadOptionsVisible] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // New thread form
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'group' | 'dm'>('group');
  const [newColor, setNewColor] = useState(THREAD_COLORS[0]);
  const [newSize, setNewSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [selectedMembers, setSelectedMembers] = useState<any[]>([]);
  const [memberSearch, setMemberSearch] = useState('');

  // Queries
  const { data: threads = [], isLoading } = useQuery({
    queryKey: ['message-threads'],
    queryFn: () => base44.entities.MessageThread.list('-last_message_at', 100),
    refetchInterval: 15000,
  });

  const { data: allMembers = [] } = useQuery({
    queryKey: ['members-for-threads'],
    queryFn: () => base44.entities.Member.filter({}),
    enabled: createModalVisible,
  });

  const filteredMembers = useMemo(() => {
    if (!memberSearch.trim()) return allMembers.slice(0, 20);
    const q = memberSearch.toLowerCase();
    return allMembers.filter((m: any) =>
      (m.full_name || m.name || '').toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q)
    ).slice(0, 20);
  }, [allMembers, memberSearch]);

  // Mutations
  const createThreadMutation = useMutation({
    mutationFn: (data: any) => base44.entities.MessageThread.create(data),
    onSuccess: (newThread: any) => {
      queryClient.invalidateQueries({ queryKey: ['message-threads'] });
      setCreateModalVisible(false);
      resetForm();
      if (newThread?.id) navigation.navigate('ChatThread', { threadId: newThread.id, threadName: newName || 'Chat' });
    },
  });

  const updateThreadMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => base44.entities.MessageThread.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['message-threads'] });
      setThreadOptionsVisible(null);
    },
  });

  const resetForm = () => { setNewName(''); setNewType('group'); setNewColor(THREAD_COLORS[0]); setNewSize('md'); setSelectedMembers([]); setMemberSearch(''); };

  const toggleMember = (member: any) => {
    setSelectedMembers((prev: any[]) => prev.find((m: any) => m.id === member.id) ? prev.filter((m: any) => m.id !== member.id) : [...prev, member]);
  };

  const handleCreateThread = () => {
    if (!newName.trim() && newType === 'group') return;
    const memberList = selectedMembers.map((m: any) => ({ email: m.email, name: m.full_name || m.name || m.email, avatar_url: m.avatar_url || m.profile_photo_url || null }));
    if (user?.email) memberList.push({ email: user.email, name: user.full_name || user.email, avatar_url: null });
    const name = newType === 'dm' && selectedMembers.length === 1 ? selectedMembers[0].full_name || selectedMembers[0].name || selectedMembers[0].email : newName.trim();
    createThreadMutation.mutate({ name, type: newType, color: newColor, size: newSize, members: memberList, member_emails: memberList.map((m: any) => m.email), last_message_at: new Date().toISOString() });
  };

  const channelThreads = threads.filter((t: any) => t.type === 'channel');
  const myThreads = threads.filter((t: any) => t.type !== 'channel');
  const filteredThreads = searchQuery.trim() ? myThreads.filter((t: any) => (t.name || '').toLowerCase().includes(searchQuery.toLowerCase())) : myThreads;
  const bottomPad = GLASS.tabBarHeight + GLASS.floatMargin + insets.bottom + 8;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: bottomPad + 20 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md }}>
            <View>
              <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>Messages</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 2 }}>{threads.length} conversations</Text>
            </View>
            {user && (
              <TouchableOpacity onPress={() => setCreateModalVisible(true)} style={{ backgroundColor: COLORS.primary, borderRadius: RADIUS.full, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={26} color={COLORS.white} />
              </TouchableOpacity>
            )}
          </View>

          {/* Search */}
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.inputBorder, borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md, marginBottom: SPACING.lg }}>
            <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
            <TextInput value={searchQuery} onChangeText={setSearchQuery} placeholder="Search conversations..." placeholderTextColor={COLORS.textMuted} style={{ flex: 1, paddingVertical: SPACING.sm + 2, paddingHorizontal: SPACING.sm, color: COLORS.white, fontSize: 14 }} />
          </View>
        </View>

        {/* ── CHANNELS (horizontal circles) ─────────────────── */}
        <View style={{ marginBottom: SPACING.lg }}>
          <TouchableOpacity onPress={() => navigation.navigate('ThreadBubbles')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5 }}>Channels</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: COLORS.primary, fontSize: 12, fontWeight: '600' }}>View All</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
            </View>
          </TouchableOpacity>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SPACING.md, gap: 4 }}>
            {channelThreads.map((thread: any) => (
              <ThreadCircle key={thread.id} thread={thread} onPress={() => navigation.navigate('ChatThread', { threadId: thread.id, threadName: thread.name })} onLongPress={() => setThreadOptionsVisible(thread)} />
            ))}
            {channelThreads.length === 0 && (
              <View style={{ paddingVertical: SPACING.xl, paddingHorizontal: SPACING.lg }}>
                <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>Run the migration SQL to create channel threads</Text>
              </View>
            )}
          </ScrollView>
        </View>

        {/* ── YOUR THREADS (bubble grid) ────────────────────── */}
        <View style={{ paddingHorizontal: SPACING.lg }}>
          <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: SPACING.sm }}>Your Threads</Text>

          {!user ? (
            <View style={{ backgroundColor: COLORS.cardBg, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.cardBorder, padding: SPACING.xl, alignItems: 'center' }}>
              <Ionicons name="lock-closed-outline" size={36} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600', marginTop: SPACING.md }}>Sign in to message</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 4, textAlign: 'center' }}>Create threads, DM members, and join group conversations</Text>
            </View>
          ) : filteredThreads.length === 0 ? (
            <View style={{ backgroundColor: COLORS.cardBg, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.cardBorder, padding: SPACING.xl, alignItems: 'center' }}>
              <Ionicons name="chatbubbles-outline" size={36} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600', marginTop: SPACING.md }}>{searchQuery ? 'No matches' : 'No threads yet'}</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 4, textAlign: 'center' }}>Tap + to start a conversation</Text>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: SPACING.xs }}>
              {filteredThreads.map((thread: any) => (
                <ThreadCircle key={thread.id} thread={thread} onPress={() => navigation.navigate('ChatThread', { threadId: thread.id, threadName: thread.name })} onLongPress={() => setThreadOptionsVisible(thread)} />
              ))}
            </View>
          )}
        </View>

        {/* ── RECENT messages list ──────────────────────────── */}
        {filteredThreads.some((t: any) => t.last_message) && (
          <View style={{ paddingHorizontal: SPACING.lg, marginTop: SPACING.xl }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: SPACING.sm }}>Recent</Text>
            {filteredThreads.filter((t: any) => t.last_message).sort((a: any, b: any) => new Date(b.last_message_at || 0).getTime() - new Date(a.last_message_at || 0).getTime()).slice(0, 5).map((thread: any) => {
              const color = thread.color || COLORS.secondary;
              return (
                <TouchableOpacity key={thread.id} onPress={() => navigation.navigate('ChatThread', { threadId: thread.id, threadName: thread.name })} activeOpacity={0.7} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm, backgroundColor: COLORS.cardBg, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.cardBorder, padding: SPACING.md, gap: SPACING.md }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color + '25', borderWidth: 1, borderColor: color + '50', alignItems: 'center', justifyContent: 'center' }}>
                    {thread.type === 'channel' ? <Text style={{ color, fontSize: 16, fontWeight: '800' }}>#</Text> : <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700' }}>{getInitials(thread.name || 'C')}</Text>}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{thread.type === 'channel' ? `#${thread.name}` : thread.name}</Text>
                      <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{timeAgo(thread.last_message_at)}</Text>
                    </View>
                    <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 2 }} numberOfLines={1}>{thread.last_message_by ? `${thread.last_message_by}: ` : ''}{thread.last_message}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* ── THREAD OPTIONS MODAL (long press — resize / color) ── */}
      <Modal visible={!!threadOptionsVisible} animationType="fade" transparent onRequestClose={() => setThreadOptionsVisible(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setThreadOptionsVisible(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: SPACING.xl }}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={{ backgroundColor: COLORS.background, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.cardBorder, padding: SPACING.lg }}>
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700', marginBottom: SPACING.lg, textAlign: 'center' }}>{threadOptionsVisible?.name}</Text>

              {/* Size */}
              <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>Circle Size</Text>
              <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.lg, justifyContent: 'center' }}>
                {(['sm', 'md', 'lg'] as const).map((s) => {
                  const sz = CIRCLE_SIZES[s];
                  const active = (threadOptionsVisible?.size || 'md') === s;
                  return (
                    <TouchableOpacity key={s} onPress={() => threadOptionsVisible && updateThreadMutation.mutate({ id: threadOptionsVisible.id, data: { size: s } })} style={{ alignItems: 'center' }}>
                      <View style={{ width: sz * 0.5, height: sz * 0.5, borderRadius: sz * 0.25, backgroundColor: active ? (threadOptionsVisible?.color || COLORS.primary) + '40' : COLORS.cardBg, borderWidth: 2, borderColor: active ? threadOptionsVisible?.color || COLORS.primary : COLORS.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: active ? COLORS.white : COLORS.textMuted, fontSize: 10, fontWeight: '700' }}>{s.toUpperCase()}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Color */}
              <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>Color</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.lg, justifyContent: 'center' }}>
                {THREAD_COLORS.map((c) => (
                  <TouchableOpacity key={c} onPress={() => threadOptionsVisible && updateThreadMutation.mutate({ id: threadOptionsVisible.id, data: { color: c } })} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: 2, borderColor: (threadOptionsVisible?.color || '') === c ? COLORS.white : 'transparent' }} />
                ))}
              </View>

              {/* Members */}
              {threadOptionsVisible?.type !== 'channel' && (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.cardBorder }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                    <Ionicons name="people-outline" size={20} color={COLORS.textSecondary} />
                    <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>{threadOptionsVisible?.member_emails?.length || 0} members</Text>
                  </View>
                  <TouchableOpacity onPress={() => { setThreadOptionsVisible(null); navigation.navigate('ChatThread', { threadId: threadOptionsVisible?.id, threadName: threadOptionsVisible?.name, showMembers: true }); }}>
                    <Text style={{ color: COLORS.primary, fontSize: 14, fontWeight: '600' }}>Manage</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity onPress={() => setThreadOptionsVisible(null)} style={{ backgroundColor: COLORS.cardBg, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center', marginTop: SPACING.sm }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 14, fontWeight: '600' }}>Close</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ── CREATE THREAD MODAL ──────────────────────────────── */}
      <Modal visible={createModalVisible} animationType="slide" transparent={false} onRequestClose={() => { setCreateModalVisible(false); resetForm(); }}>
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: COLORS.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: insets.top + SPACING.sm, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder }}>
            <TouchableOpacity onPress={() => { setCreateModalVisible(false); resetForm(); }}><Ionicons name="close" size={26} color={COLORS.white} /></TouchableOpacity>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700' }}>New Thread</Text>
            <TouchableOpacity onPress={handleCreateThread} disabled={(!newName.trim() && newType === 'group') || selectedMembers.length === 0 || createThreadMutation.isPending} style={{ backgroundColor: (newName.trim() || newType === 'dm') && selectedMembers.length > 0 ? COLORS.primary : COLORS.cardBorder, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm }}>
              <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }}>{createThreadMutation.isPending ? 'Creating...' : 'Create'}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1, padding: SPACING.lg }} keyboardShouldPersistTaps="handled">
            {/* Type */}
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>Type</Text>
            <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
              {([{ key: 'group' as const, label: 'Group', icon: 'people-outline' as const, desc: 'Multi-person thread' }, { key: 'dm' as const, label: 'Direct', icon: 'person-outline' as const, desc: '1-on-1 message' }]).map((opt) => (
                <TouchableOpacity key={opt.key} onPress={() => setNewType(opt.key)} style={{ flex: 1, alignItems: 'center', paddingVertical: SPACING.md, borderRadius: RADIUS.lg, backgroundColor: newType === opt.key ? COLORS.primary + '20' : COLORS.cardBg, borderWidth: 1.5, borderColor: newType === opt.key ? COLORS.primary : COLORS.cardBorder, gap: 4 }}>
                  <Ionicons name={opt.icon} size={24} color={newType === opt.key ? COLORS.primary : COLORS.textSecondary} />
                  <Text style={{ color: newType === opt.key ? COLORS.white : COLORS.textSecondary, fontSize: 14, fontWeight: '600' }}>{opt.label}</Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>{opt.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Name (group) */}
            {newType === 'group' && (
              <View style={{ marginBottom: SPACING.lg }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>Thread Name</Text>
                <TextInput value={newName} onChangeText={setNewName} placeholder="e.g. Weekend Plans, Study Group..." placeholderTextColor={COLORS.textMuted} style={{ backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.inputBorder, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, color: COLORS.white, fontSize: 15 }} />
              </View>
            )}

            {/* Color & Size (group) */}
            {newType === 'group' && (
              <View style={{ flexDirection: 'row', gap: SPACING.lg, marginBottom: SPACING.lg }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>Color</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {THREAD_COLORS.map((c) => <TouchableOpacity key={c} onPress={() => setNewColor(c)} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c, borderWidth: 2, borderColor: newColor === c ? COLORS.white : 'transparent' }} />)}
                  </View>
                </View>
                <View>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>Size</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {(['sm', 'md', 'lg'] as const).map((s) => (
                      <TouchableOpacity key={s} onPress={() => setNewSize(s)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: newSize === s ? newColor + '40' : COLORS.cardBg, borderWidth: 2, borderColor: newSize === s ? newColor : COLORS.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: newSize === s ? COLORS.white : COLORS.textMuted, fontSize: 10, fontWeight: '700' }}>{s.toUpperCase()}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {/* Preview */}
            {newType === 'group' && newName.trim() !== '' && (
              <View style={{ alignItems: 'center', marginBottom: SPACING.lg }}>
                <Text style={{ color: COLORS.textMuted, fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>Preview</Text>
                <ThreadCircle thread={{ name: newName, type: 'group', color: newColor, size: newSize, members: selectedMembers.map((m: any) => ({ name: m.full_name || m.name || m.email })), member_emails: selectedMembers.map((m: any) => m.email) }} onPress={() => {}} onLongPress={() => {}} />
              </View>
            )}

            {/* Member picker */}
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>{newType === 'dm' ? 'Select Person' : 'Add Members'}</Text>
            {selectedMembers.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: SPACING.sm }}>
                {selectedMembers.map((m: any) => (
                  <TouchableOpacity key={m.id} onPress={() => toggleMember(m)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: newColor + '30', borderRadius: RADIUS.pill, paddingHorizontal: SPACING.sm, paddingVertical: 5 }}>
                    <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: newColor + '60', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: COLORS.white, fontSize: 8, fontWeight: '700' }}>{getInitials(m.full_name || m.name || 'U')}</Text>
                    </View>
                    <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600' }}>{m.full_name || m.name || m.email}</Text>
                    <Ionicons name="close-circle" size={14} color={COLORS.white} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TextInput value={memberSearch} onChangeText={setMemberSearch} placeholder="Search members..." placeholderTextColor={COLORS.textMuted} style={{ backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.inputBorder, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, color: COLORS.white, fontSize: 14, marginBottom: SPACING.sm }} />

            <View style={{ maxHeight: 240 }}>
              <ScrollView nestedScrollEnabled>
                {filteredMembers.map((m: any) => {
                  const isSelected = selectedMembers.find((s: any) => s.id === m.id);
                  const isDisabled = newType === 'dm' && selectedMembers.length >= 1 && !isSelected;
                  return (
                    <TouchableOpacity key={m.id} onPress={() => !isDisabled && toggleMember(m)} disabled={isDisabled} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.sm + 2, paddingHorizontal: SPACING.md, borderRadius: RADIUS.md, backgroundColor: isSelected ? newColor + '15' : 'transparent', opacity: isDisabled ? 0.4 : 1, marginBottom: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: isSelected ? newColor + '40' : COLORS.cardBg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: isSelected ? newColor : COLORS.cardBorder }}>
                          <Text style={{ color: isSelected ? COLORS.white : COLORS.textSecondary, fontSize: 12, fontWeight: '700' }}>{getInitials(m.full_name || m.name || 'U')}</Text>
                        </View>
                        <View>
                          <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '500' }}>{m.full_name || m.name || 'Unknown'}</Text>
                          {m.membership_tier && <Text style={{ color: COLORS.textMuted, fontSize: 11, textTransform: 'capitalize' }}>{m.membership_tier} member</Text>}
                        </View>
                      </View>
                      {isSelected && <Ionicons name="checkmark-circle" size={22} color={newColor} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
