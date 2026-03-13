import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, Linking, RefreshControl, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const HERO_IMG = require('../../assets/hero-event-1.jpg');
const FALLBACK_THUMB = require('../../assets/hero-event-3.jpg');
const { width: SCREEN_W } = Dimensions.get('window');

export default function VideosScreen() {
  const { data: videos = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['videos'],
    queryFn: () => base44.entities.Video.list('-created_date', 50),
  });

  if (isLoading) return <LoadingScreen message="Loading Videos..." />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      {/* Hero banner */}
      <ImageBackground source={HERO_IMG} style={{ height: 150 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.4)', 'rgba(13,6,40,0.9)']}
          style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg }}
        >
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold' }}>Videos</Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>
            Change Your Lens Series & more from D216
          </Text>
        </LinearGradient>
      </ImageBackground>

      <View style={{ padding: SPACING.lg, paddingTop: SPACING.md }}>
        {videos.length === 0 ? (
          <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
            <Icon name="video" size={48} color={COLORS.textMuted} style={{ marginBottom: SPACING.md }} />
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }}>No videos available yet</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', marginTop: SPACING.xs }}>
              Check back soon for our Change Your Lens interviews and panels
            </Text>
          </Card>
        ) : (
          videos.map((video: any) => (
            <TouchableOpacity
              key={video.id}
              style={{ marginBottom: SPACING.lg }}
              activeOpacity={0.8}
              onPress={() => { if (video.url) Linking.openURL(video.url); }}
            >
              <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.md, borderWidth: 1, borderColor: 'rgba(50,16,252,0.2)' }}>
                <ImageBackground
                  source={video.thumbnail_url ? { uri: video.thumbnail_url } : FALLBACK_THUMB}
                  style={{ height: 190 }}
                  imageStyle={{ resizeMode: 'cover' }}
                >
                  <LinearGradient
                    colors={['rgba(0,0,0,0.1)', 'rgba(13,6,40,0.8)']}
                    style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
                  >
                    {/* Play button overlay */}
                    <View style={{
                      width: 56, height: 56, borderRadius: 28,
                      backgroundColor: 'rgba(50,16,252,0.85)', alignItems: 'center', justifyContent: 'center',
                      ...SHADOWS.lg,
                    }}>
                      <View style={{
                        width: 0, height: 0,
                        borderLeftWidth: 18, borderTopWidth: 11, borderBottomWidth: 11,
                        borderLeftColor: COLORS.white, borderTopColor: 'transparent', borderBottomColor: 'transparent',
                        marginLeft: 4,
                      }} />
                    </View>
                  </LinearGradient>
                </ImageBackground>

                {/* Info */}
                <View style={{ backgroundColor: COLORS.cardBg, padding: SPACING.md }}>
                  <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700', marginBottom: 3 }} numberOfLines={2}>
                    {video.title}
                  </Text>
                  {video.description && (
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginBottom: 4 }} numberOfLines={2}>
                      {video.description}
                    </Text>
                  )}
                  {video.category && (
                    <Badge color={COLORS.primaryLight}>{video.category}</Badge>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}
