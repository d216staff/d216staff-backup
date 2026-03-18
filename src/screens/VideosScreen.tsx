import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image, RefreshControl,
  FlatList, Dimensions, TextInput,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { LoadingScreen } from '../components/ui/Common';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W - SPACING.lg * 2;
const FEATURED_H = 220;
const THUMB_H = 100;

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  marquee_event: 'Marquee Events',
  interview: 'Interviews',
  workshop: 'Workshops',
  panel: 'Panels',
  district_house: 'District House',
};

const CATEGORY_COLORS: Record<string, string> = {
  marquee_event: COLORS.purple,
  interview: COLORS.cyan,
  workshop: COLORS.pink,
  panel: '#f59e0b',
  district_house: COLORS.orange,
};

function formatDuration(mins: number) {
  if (!mins) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}:00`;
}

export default function VideosScreen() {
  const navigation = useNavigation<any>();
  const [selectedCat, setSelectedCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: videos = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['videos'],
    queryFn: () => base44.entities.Video.list('-created_date', 100),
  });

  const categories = useMemo(() => {
    const cats = new Set(videos.map((v: any) => v.category).filter(Boolean));
    return ['all', ...Array.from(cats)];
  }, [videos]);

  // Count videos per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: videos.length };
    videos.forEach((v: any) => {
      if (v.category) counts[v.category] = (counts[v.category] || 0) + 1;
    });
    return counts;
  }, [videos]);

  const filtered = useMemo(() => {
    let list = videos;
    if (selectedCat !== 'all') {
      list = list.filter((v: any) => v.category === selectedCat);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((v: any) =>
        v.title?.toLowerCase().includes(q) ||
        v.speaker_name?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [videos, selectedCat, searchQuery]);

  const featured = filtered[0];
  const rest = filtered.slice(1);

  if (isLoading) return <LoadingScreen message="Loading Videos..." />;

  const openVideo = (video: any) => {
    navigation.navigate('VideoPlayer', { video, allVideos: filtered });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      {/* Header */}
      <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.md }}>
        <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold' }}>
          Videos
        </Text>
        <Text style={{ color: COLORS.textMuted, fontSize: 14, marginTop: 2 }}>
          {videos.length} videos from District216
        </Text>
      </View>

      {/* Search bar */}
      <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.md }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: COLORS.inputBg,
          borderRadius: RADIUS.pill,
          borderWidth: 1,
          borderColor: 'rgba(50,16,252,0.25)',
          paddingHorizontal: SPACING.md,
          height: 42,
        }}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search videos or speakers..."
            placeholderTextColor="rgba(114,124,255,0.4)"
            style={{
              flex: 1,
              color: COLORS.white,
              fontSize: 14,
              marginLeft: SPACING.sm,
              paddingVertical: 0,
            }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, gap: SPACING.sm }}
      >
        {categories.map((cat) => {
          const active = cat === selectedCat;
          const count = categoryCounts[cat] || 0;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCat(cat)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: RADIUS.pill,
                backgroundColor: active ? COLORS.primary : 'rgba(50,16,252,0.15)',
                borderWidth: 1,
                borderColor: active ? COLORS.primary : 'rgba(114,124,255,0.25)',
                gap: 5,
              }}
            >
              <Text style={{
                color: active ? COLORS.white : COLORS.textSecondary,
                fontSize: 13,
                fontWeight: active ? '700' : '500',
              }}>
                {CATEGORY_LABELS[cat] || cat}
              </Text>
              <View style={{
                backgroundColor: active ? 'rgba(255,255,255,0.25)' : 'rgba(114,124,255,0.2)',
                borderRadius: 10,
                minWidth: 20,
                height: 18,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 5,
              }}>
                <Text style={{ color: active ? '#fff' : COLORS.textMuted, fontSize: 10, fontWeight: '700' }}>
                  {count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filtered.length === 0 ? (
        <View style={{ padding: SPACING.xl * 2, alignItems: 'center' }}>
          <Ionicons name="videocam-off-outline" size={48} color={COLORS.textMuted} />
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.md, fontSize: 16, fontWeight: '600' }}>
            {searchQuery ? 'No matching videos' : 'No videos available yet'}
          </Text>
          {searchQuery ? (
            <Text style={{ color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.xs, fontSize: 13 }}>
              Try adjusting your search or filters
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          {/* Featured / hero card */}
          {featured && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => openVideo(featured)}
              style={{ marginHorizontal: SPACING.lg, marginBottom: SPACING.lg, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.lg }}
            >
              <View>
                <Image
                  source={{ uri: featured.thumbnail_url }}
                  style={{ width: '100%', height: FEATURED_H, backgroundColor: COLORS.cardBg }}
                  resizeMode="cover"
                />
                {/* Gradient overlay */}
                <LinearGradient
                  colors={['transparent', 'rgba(13,6,40,0.4)', 'rgba(13,6,40,0.9)']}
                  style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: FEATURED_H * 0.7 }}
                />
                {/* Play overlay */}
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: FEATURED_H, justifyContent: 'center', alignItems: 'center' }}>
                  <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(50,16,252,0.7)', justifyContent: 'center', alignItems: 'center', ...SHADOWS.md }}>
                    <Ionicons name="play" size={28} color="#fff" style={{ marginLeft: 3 }} />
                  </View>
                </View>
                {/* Duration badge */}
                {featured.duration_minutes > 0 && (
                  <View style={{ position: 'absolute', top: SPACING.sm, right: SPACING.sm, backgroundColor: 'rgba(0,0,0,0.75)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="time-outline" size={10} color="#fff" />
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600' }}>{formatDuration(featured.duration_minutes)}</Text>
                  </View>
                )}
                {/* Category badge on image */}
                {featured.category && (
                  <View style={{ position: 'absolute', top: SPACING.sm, left: SPACING.sm, backgroundColor: (CATEGORY_COLORS[featured.category] || COLORS.primary) + '30', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: (CATEGORY_COLORS[featured.category] || COLORS.primary) + '50' }}>
                    <Text style={{ color: CATEGORY_COLORS[featured.category] || COLORS.secondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      {CATEGORY_LABELS[featured.category] || featured.category}
                    </Text>
                  </View>
                )}
                {/* Featured label + title overlaid at bottom */}
                <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: SPACING.md }}>
                  <Text style={{ color: COLORS.secondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>
                    Featured
                  </Text>
                  <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: '700', lineHeight: 22 }} numberOfLines={2}>
                    {featured.title}
                  </Text>
                  {featured.speaker_name && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <Ionicons name="person-outline" size={11} color={COLORS.textMuted} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{featured.speaker_name}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          )}

          {/* Section label */}
          {rest.length > 0 && (
            <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm }}>
              <Text style={{ color: COLORS.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                All Videos
              </Text>
            </View>
          )}

          {/* Video list */}
          <View style={{ paddingHorizontal: SPACING.lg }}>
            {rest.map((video: any) => (
              <TouchableOpacity
                key={video.id}
                activeOpacity={0.8}
                onPress={() => openVideo(video)}
                style={{
                  flexDirection: 'row',
                  marginBottom: SPACING.md,
                  borderRadius: RADIUS.lg,
                  backgroundColor: COLORS.cardBg,
                  borderWidth: 1,
                  borderColor: COLORS.cardBorder,
                  overflow: 'hidden',
                }}
              >
                {/* Thumbnail */}
                <View style={{ width: 150, height: THUMB_H }}>
                  <Image
                    source={{ uri: video.thumbnail_url }}
                    style={{ width: 150, height: THUMB_H, backgroundColor: 'rgba(50,16,252,0.15)' }}
                    resizeMode="cover"
                  />
                  {/* Play icon */}
                  <View style={{ position: 'absolute', top: 0, left: 0, width: 150, height: THUMB_H, justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(50,16,252,0.6)', justifyContent: 'center', alignItems: 'center' }}>
                      <Ionicons name="play" size={16} color="#fff" style={{ marginLeft: 2 }} />
                    </View>
                  </View>
                  {/* Duration */}
                  {video.duration_minutes > 0 && (
                    <View style={{ position: 'absolute', bottom: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.75)', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 3 }}>
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '600' }}>{formatDuration(video.duration_minutes)}</Text>
                    </View>
                  )}
                </View>

                {/* Info */}
                <View style={{ flex: 1, padding: SPACING.sm, justifyContent: 'center' }}>
                  <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600', lineHeight: 18 }} numberOfLines={2}>
                    {video.title}
                  </Text>
                  {video.speaker_name && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 }}>
                      <Ionicons name="person-outline" size={10} color={COLORS.textMuted} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{video.speaker_name}</Text>
                    </View>
                  )}
                  {video.category && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4

 }}>
                      <View style={{
                        backgroundColor: (CATEGORY_COLORS[video.category] || COLORS.primary) + '20',
                        paddingHorizontal: 7,
                        paddingVertical: 2,
                        borderRadius: RADIUS.pill,
                      }}>
                        <Text style={{ color: CATEGORY_COLORS[video.category] || COLORS.textMuted, fontSize: 9, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 }}>
                          {CATEGORY_LABELS[video.category] || video.category}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
