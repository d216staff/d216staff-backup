import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, Linking, Alert, Image } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { formatDistanceToNow } from 'date-fns';
import { htmlToPlainText } from '../utils';

const COMMUNITY_URL = 'https://community.district216.com';
const REFETCH = 60_000;

const ROLE_LEVELS: Record<string, number> = { admin: 3, manager: 2, volunteer: 1, member: 0 };
const isAdmin = (u: any) => (ROLE_LEVELS[u?.role] ?? 0) >= 3;

function StatTile({ icon, label, value, color, sublabel }: { icon: string; label: string; value: string | number; color: string; sublabel?: string }) {
  return (
    <View style={{ width: '48%', marginBottom: SPACING.sm }}>
      <Card style={{ padding: SPACING.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color + '25', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm }}>
            <Icon name={icon} size={14} color={color} />
          </View>
          <Text style={{ color: COLORS.textSecondary, fontSize: 11, flex: 1 }} numberOfLines={1}>{label}</Text>
        </View>
        <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold' }} numberOfLines={1}>{value}</Text>
        {sublabel ? <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 2 }} numberOfLines={1}>{sublabel}</Text> : null}
      </Card>
    </View>
  );
}

function PostRow({ post }: { post: any }) {
  return (
    <Card style={{ padding: SPACING.md, marginBottom: SPACING.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.cyan + '30', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm }}>
          <Text style={{ color: COLORS.cyan, fontWeight: 'bold', fontSize: 12 }}>
            {(post.author_name || '?').trim().charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600', flex: 1 }} numberOfLines={1}>
          {post.author_name || post.author_email || 'Unknown'}
        </Text>
        {post.is_pinned && (
          <View style={{ backgroundColor: COLORS.warning + '30', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 4 }}>
            <Text style={{ color: COLORS.warning, fontSize: 9, fontWeight: '700' }}>PINNED</Text>
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
        <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>#{post.space_name || '—'}</Text>
        {post.published_at ? (
          <Text style={{ color: COLORS.textMuted, fontSize: 10, marginLeft: 8 }}>
            · {formatDistanceToNow(new Date(post.published_at), { addSuffix: true })}
          </Text>
        ) : null}
      </View>
      {post.title ? (
        <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600', marginBottom: 4 }} numberOfLines={2}>{post.title}</Text>
      ) : null}
      {post.body_preview ? (
        <Text style={{ color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 }} numberOfLines={3}>{htmlToPlainText(post.body_preview)}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="heart-outline" size={12} color={COLORS.textMuted} />
          <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{post.likes_count || 0}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="chatbubble-outline" size={12} color={COLORS.textMuted} />
          <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{post.comments_count || 0}</Text>
        </View>
      </View>
    </Card>
  );
}

export default function CircleHubScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isStaff = isAdmin(user);

  const [tab, setTab] = useState<'feed' | 'members' | 'leaders' | 'spaces' | 'tags'>('feed');
  const [search, setSearch] = useState('');

  const { data: posts = [], isLoading: postsLoading, refetch: refetchPosts, isRefetching } = useQuery({
    queryKey: ['mobile-circle-posts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('circle_posts')
        .select('*')
        .order('published_at', { ascending: false })
        .limit(150);
      if (error) throw error;
      return data || [];
    },
    enabled: !!isStaff,
    refetchInterval: REFETCH,
  });

  const { data: spaces = [], refetch: refetchSpaces } = useQuery({
    queryKey: ['mobile-circle-spaces'],
    queryFn: async () => {
      const { data, error } = await supabase.from('circle_spaces').select('*');
      if (error) throw error;
      return (data || []).sort((a: any, b: any) => (Number(b.post_count) || 0) - (Number(a.post_count) || 0));
    },
    enabled: !!isStaff,
  });

  const { data: members = [], refetch: refetchMembers } = useQuery({
    queryKey: ['mobile-circle-members'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('members')
        .select('id, full_name, profile_photo_url, interests, last_sync_date, circle_so_id, circle_profile')
        .not('circle_so_id', 'is', null);
      if (error) throw error;
      return data || [];
    },
    enabled: !!isStaff,
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('sync-circle', { body: {} });
      if (error) throw error;
      return data;
    },
    onSuccess: (res: any) => {
      Alert.alert('Circle synced', `${res?.synced ?? 0} members · ${res?.spaces_synced ?? 0} spaces · ${res?.posts_synced ?? 0} posts`);
      queryClient.invalidateQueries({ queryKey: ['mobile-circle-posts'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-circle-spaces'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-circle-members'] });
    },
    onError: (e: any) => Alert.alert('Sync failed', String(e?.message || e)),
  });

  const filteredPosts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return posts;
    return posts.filter((p: any) => {
      const hay = `${p.title || ''} ${p.body_preview || ''} ${p.author_name || ''} ${p.space_name || ''}`.toLowerCase();
      return hay.includes(term);
    });
  }, [posts, search]);

  const stats = useMemo(() => {
    const totalLikes = posts.reduce((s: number, p: any) => s + (Number(p.likes_count) || 0), 0);
    const totalComments = posts.reduce((s: number, p: any) => s + (Number(p.comments_count) || 0), 0);
    const pinned = posts.filter((p: any) => p.is_pinned).length;
    return { totalLikes, totalComments, pinned };
  }, [posts]);

  const interestCloud = useMemo(() => {
    const counts = new Map<string, number>();
    members.forEach((m: any) => {
      (Array.isArray(m.interests) ? m.interests : []).forEach((t: any) => {
        const k = String(t).trim();
        if (!k) return;
        counts.set(k, (counts.get(k) || 0) + 1);
      });
    });
    return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 30);
  }, [members]);

  const leaders = useMemo(() => {
    return members
      .map((m: any) => ({
        m,
        points: Number(m.circle_profile?.gamification_stats?.total_points) || 0,
        level: Number(m.circle_profile?.gamification_stats?.current_level) || 1,
      }))
      .filter((x: any) => x.points > 0 || x.level > 1)
      .sort((a: any, b: any) => b.points - a.points || b.level - a.level)
      .slice(0, 20);
  }, [members]);

  const refresh = () => {
    refetchPosts();
    refetchSpaces();
    refetchMembers();
  };

  if (!isStaff) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg }}>
        <HeaderBack title="Circle Hub" onBack={() => navigation.goBack()} />
        <Text style={{ color: COLORS.textSecondary, marginTop: 80 }}>Staff only.</Text>
      </View>
    );
  }

  if (postsLoading && posts.length === 0) return <LoadingScreen />;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <HeaderBack title="Circle Hub" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={{ padding: SPACING.md, paddingBottom: 80 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refresh} tintColor={COLORS.cyan} />}
      >
        {/* Stats */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.sm }}>
          <StatTile icon="people-outline" label="Synced members" value={members.length} color={COLORS.cyan} />
          <StatTile icon="grid-outline" label="Spaces" value={spaces.length} color={COLORS.success} />
          <StatTile icon="chatbubbles-outline" label="Posts" value={posts.length} color={COLORS.purple} />
          <StatTile icon="heart-outline" label="Likes" value={stats.totalLikes} color={COLORS.danger} sublabel={`${stats.totalComments} comments`} />
        </View>

        {/* Actions */}
        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md }}>
          <Button
            title={syncMutation.isPending ? 'Syncing…' : 'Sync now'}
            icon={<Icon name="sync-outline" size={16} color={COLORS.white} />}
            onPress={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            style={{ flex: 1 } as any}
          />
          <Button
            title="Open Circle"
            icon={<Icon name="open-outline" size={16} color={COLORS.cyan} />}
            variant="outline"
            onPress={() => Linking.openURL(COMMUNITY_URL)}
            style={{ flex: 1 } as any}
          />
        </View>

        {/* Tabs */}
        <View style={{ flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: 4, marginBottom: SPACING.md }}>
          {(['feed', 'members', 'leaders', 'spaces', 'tags'] as const).map(t => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={{ flex: 1, paddingVertical: 8, borderRadius: RADIUS.sm, backgroundColor: tab === t ? COLORS.cyan : 'transparent', alignItems: 'center' }}
            >
              <Text style={{ color: tab === t ? COLORS.white : COLORS.textSecondary, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' }}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'feed' && (
          <>
            <Input
              placeholder="Search posts, authors, spaces…"
              value={search}
              onChangeText={setSearch}
              containerStyle={{ marginBottom: SPACING.sm } as any}
            />
            {filteredPosts.length === 0 ? (
              <Card style={{ padding: SPACING.lg, alignItems: 'center' }}>
                <Icon name="chatbubbles-outline" size={32} color={COLORS.textMuted} />
                <Text style={{ color: COLORS.textSecondary, marginTop: SPACING.sm }}>
                  {posts.length === 0 ? 'No posts cached yet. Tap Sync now.' : 'No matches.'}
                </Text>
              </Card>
            ) : (
              filteredPosts.map((p: any) => <PostRow key={p.id || p.circle_post_id} post={p} />)
            )}
          </>
        )}

        {tab === 'members' && (
          <>
            {members.length === 0 ? (
              <Card style={{ padding: SPACING.lg, alignItems: 'center' }}>
                <Text style={{ color: COLORS.textSecondary }}>No Circle members synced yet.</Text>
              </Card>
            ) : members.map((m: any) => {
              const cp = m.circle_profile || {};
              const gs = cp.gamification_stats || {};
              return (
                <Card key={m.id} style={{ padding: SPACING.md, marginBottom: SPACING.sm }}>
                  <View style={{ flexDirection: 'row' }}>
                    {(cp.avatar_url || m.profile_photo_url) ? (
                      <Image source={{ uri: cp.avatar_url || m.profile_photo_url }} style={{ width: 40, height: 40, borderRadius: 20, marginRight: SPACING.sm }} />
                    ) : (
                      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.cyan + '30', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm }}>
                        <Text style={{ color: COLORS.cyan, fontWeight: '700' }}>{(m.full_name || '?').charAt(0).toUpperCase()}</Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }} numberOfLines={1}>{m.full_name}</Text>
                        {gs.current_level ? (
                          <View style={{ backgroundColor: COLORS.cyan + '20', paddingHorizontal: 6, borderRadius: 4 }}>
                            <Text style={{ color: COLORS.cyan, fontSize: 9, fontWeight: '700' }}>L{gs.current_level}</Text>
                          </View>
                        ) : null}
                      </View>
                      {cp.headline ? <Text style={{ color: COLORS.cyan, fontSize: 11 }} numberOfLines={1}>{cp.headline}</Text> : null}
                      {cp.location ? <Text style={{ color: COLORS.textMuted, fontSize: 11 }} numberOfLines={1}>📍 {cp.location}</Text> : null}
                      {(cp.profession || cp.company) ? (
                        <Text style={{ color: COLORS.textMuted, fontSize: 11 }} numberOfLines={1}>
                          {[cp.profession, cp.company].filter(Boolean).join(' · ')}
                        </Text>
                      ) : null}
                      <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                        <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>📝 {cp.posts_count ?? 0}</Text>
                        <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>💬 {cp.comments_count ?? 0}</Text>
                        {gs.total_points > 0 && <Text style={{ color: COLORS.warning, fontSize: 11 }}>⭐ {gs.total_points}</Text>}
                      </View>
                    </View>
                    {cp.profile_url ? (
                      <TouchableOpacity onPress={() => Linking.openURL(cp.profile_url)} style={{ padding: 4 }}>
                        <Icon name="open-outline" size={18} color={COLORS.cyan} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </Card>
              );
            })}
          </>
        )}

        {tab === 'leaders' && (
          <>
            {leaders.length === 0 ? (
              <Card style={{ padding: SPACING.lg, alignItems: 'center' }}>
                <Text style={{ color: COLORS.textSecondary }}>No gamification data yet.</Text>
              </Card>
            ) : (
              <Card style={{ padding: SPACING.md }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>
                  Gamification leaderboard ({leaders.length})
                </Text>
                {leaders.map((l: any, i: number) => {
                  const cp = l.m.circle_profile || {};
                  return (
                    <View key={l.m.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: i === leaders.length - 1 ? 0 : 1, borderBottomColor: COLORS.border }}>
                      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: i < 3 ? COLORS.warning + '25' : COLORS.surface, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                        <Text style={{ color: i < 3 ? COLORS.warning : COLORS.textSecondary, fontSize: 11, fontWeight: '700' }}>{i + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: COLORS.white, fontSize: 13 }} numberOfLines={1}>{l.m.full_name}</Text>
                        <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>L{l.level} · {cp.gamification_stats?.current_level_name || ''}</Text>
                      </View>
                      <Text style={{ color: COLORS.warning, fontWeight: '700' }}>{l.points} pts</Text>
                    </View>
                  );
                })}
              </Card>
            )}
          </>
        )}

        {tab === 'spaces' && (
          <>
            {spaces.length === 0 ? (
              <Card style={{ padding: SPACING.lg, alignItems: 'center' }}>
                <Text style={{ color: COLORS.textSecondary }}>No spaces synced yet.</Text>
              </Card>
            ) : spaces.map((s: any) => (
              <Card key={s.id || s.circle_space_id} style={{ padding: SPACING.md, marginBottom: SPACING.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: COLORS.cyan + '25', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm }}>
                    <Icon name={s.is_private ? 'lock-closed-outline' : 'globe-outline'} size={18} color={COLORS.cyan} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }} numberOfLines={1}>{s.name}</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                      {s.is_private ? 'Private' : 'Public'} · {s.member_count || 0} members · {s.post_count || 0} posts
                    </Text>
                  </View>
                </View>
              </Card>
            ))}
          </>
        )}

        {tab === 'tags' && (
          <Card style={{ padding: SPACING.md }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: SPACING.sm }}>
              Member interests ({interestCloud.length})
            </Text>
            {interestCloud.length === 0 ? (
              <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>No interests synced yet.</Text>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {interestCloud.map(tag => (
                  <View
                    key={tag.name}
                    style={{
                      backgroundColor: COLORS.cyan + '15',
                      borderColor: COLORS.cyan + '40',
                      borderWidth: 1,
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                    }}
                  >
                    <Text style={{ color: COLORS.cyan, fontSize: 11 }}>
                      {tag.name} <Text style={{ color: COLORS.cyan, fontWeight: '700' }}>{tag.count}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
