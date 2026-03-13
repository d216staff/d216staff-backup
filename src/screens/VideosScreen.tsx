import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Linking, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingScreen } from '../components/ui/Common';

export default function VideosScreen() {
  const { data: videos = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['videos'],
    queryFn: () => base44.entities.Video.list('-created_date', 50),
  });

  if (isLoading) return <LoadingScreen message="Loading Videos..." />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold', marginBottom: SPACING.lg }}>
        Videos
      </Text>

      {videos.length === 0 ? (
        <Card>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', padding: SPACING.xl }}>
            No videos available yet
          </Text>
        </Card>
      ) : (
        videos.map((video: any) => (
          <TouchableOpacity
            key={video.id}
            style={{ marginBottom: SPACING.lg }}
            onPress={() => {
              if (video.url) Linking.openURL(video.url);
            }}
          >
            <Card>
              {video.thumbnail_url && (
                <Image
                  source={{ uri: video.thumbnail_url }}
                  style={{ width: '100%', height: 200, borderRadius: RADIUS.md, marginBottom: SPACING.md }}
                  resizeMode="cover"
                />
              )}
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }}>{video.title}</Text>
              {video.description && (
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.sm }} numberOfLines={2}>
                  {video.description}
                </Text>
              )}
              {video.category && (
                <Badge color={COLORS.primaryLight} style={{ marginTop: SPACING.sm }}>
                  {video.category}
                </Badge>
              )}
            </Card>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}
