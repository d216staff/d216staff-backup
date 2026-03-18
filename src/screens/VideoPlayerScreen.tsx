import React, { useState, useMemo } from 'react';
import { View, Text, Dimensions, TouchableOpacity, ActivityIndicator, ScrollView, Image } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_W } = Dimensions.get('window');

const CATEGORY_LABELS: Record<string, string> = {
  marquee_event: 'Marquee Events',
  interview: 'Interviews',
  workshop: 'Workshops',
  panel: 'Panels',
  district_house: 'District House',
};

const CATEGORY_COLORS: Record<string, string> = {
  marquee_event: '#a855f7',
  interview: '#06b6d4',
  workshop: '#ec4899',
  panel: '#f59e0b',
  district_house: '#f97316',
};

function extractVideoId(url: string): string | null {
  const match = url.match(/(?:v=|\/embed\/|\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function formatDuration(mins: number) {
  if (!mins) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function VideoPlayerScreen({ route, navigation }: any) {
  const { video: initialVideo, allVideos = [] } = route.params;
  const [currentVideo, setCurrentVideo] = useState(initialVideo);
  const [loading, setLoading] = useState(true);

  const videoId = extractVideoId(currentVideo.video_url || currentVideo.url || '');

  // Calculate prev/next
  const currentIndex = allVideos.findIndex((v: any) => v.id === currentVideo.id);
  const prevVideo = currentIndex > 0 ? allVideos[currentIndex - 1] : null;
  const nextVideo = currentIndex < allVideos.length - 1 ? allVideos[currentIndex + 1] : null;
  const upNextVideos = allVideos.filter((v: any) => v.id !== currentVideo.id).slice(0, 6);

  const catColor = CATEGORY_COLORS[currentVideo.category] || COLORS.secondary;

  const embedHtml = videoId
    ? `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>*{margin:0;padding:0;box-sizing:border-box}body{background:#000;overflow:hidden}
iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}</style>
</head><body>
<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1"
  allow="autoplay;encrypted-media;fullscreen;picture-in-picture"
  allowfullscreen></iframe>
</body></html>`
    : null;

  const switchVideo = (video: any) => {
    setLoading(true);
    setCurrentVideo(video);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {/* Video player area */}
      <View style={{ width: SCREEN_W, aspectRatio: 16 / 9, backgroundColor: '#000' }}>
        {embedHtml ? (
          <>
            <WebView
              key={currentVideo.id}
              source={{ html: embedHtml }}
              style={{ flex: 1, backgroundColor: '#000' }}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              onLoadEnd={() => setLoading(false)}
            />
            {loading && (
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={COLORS.primary} />
              </View>
            )}
          </>
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Ionicons name="alert-circle-outline" size={40} color={COLORS.textSecondary} />
            <Text style={{ color: COLORS.textSecondary, marginTop: SPACING.sm }}>Video unavailable</Text>
          </View>
        )}
      </View>

      {/* Scrollable info + Up Next */}
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Video info */}
        <View style={{ padding: SPACING.lg }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700', lineHeight: 24 }}>
            {currentVideo.title}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: SPACING.md, flexWrap: 'wrap' }}>
            {currentVideo.category && (
              <View style={{ backgroundColor: catColor + '20', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: catColor + '40' }}>
                <Text style={{ color: catColor, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 }}>
                  {CATEGORY_LABELS[currentVideo.category] || currentVideo.category?.replace(/_/g, ' ')}
                </Text>
              </View>
            )}
            {currentVideo.duration_minutes > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
                <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
                  {formatDuration(currentVideo.duration_minutes)}
                </Text>
              </View>
            )}
            {currentVideo.speaker_name && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="person-outline" size={13} color={COLORS.textMuted} />
                <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
                  {currentVideo.speaker_name}
                </Text>
              </View>
            )}
          </View>

          {/* Prev / Next navigation */}
          {allVideos.length > 1 && (
            <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.lg }}>
              <TouchableOpacity
                onPress={() => prevVideo && switchVideo(prevVideo)}
                disabled={!prevVideo}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: RADIUS.lg,
                  backgroundColor: prevVideo ? 'rgba(50,16,252,0.15)' : 'rgba(50,16,252,0.05)',
                  borderWidth: 1,
                  borderColor: prevVideo ? 'rgba(50,16,252,0.3)' : 'rgba(50,16,252,0.1)',
                  opacity: prevVideo ? 1 : 0.4,
                }}
              >
                <Ionicons name="chevron-back" size={16} color={COLORS.secondary} />
                <Text style={{ color: COLORS.secondary, fontSize: 13, fontWeight: '600' }}>Previous</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => nextVideo && switchVideo(nextVideo)}
                disabled={!nextVideo}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: RADIUS.lg,
                  backgroundColor: nextVideo ? COLORS.primary : 'rgba(50,16,252,0.05)',
                  opacity: nextVideo ? 1 : 0.4,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Next</Text>
                <Ionicons name="chevron-forward" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          )}

          {currentVideo.description && (
            <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, lineHeight: 21, marginTop: SPACING.lg }}>
              {currentVideo.description}
            </Text>
          )}
        </View>

        {/* Up Next section */}
        {upNextVideos.length > 0 && (
          <View style={{ paddingHorizontal: SPACING.lg }}>
            <Text style={{ color: COLORS.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: SPACING.md }}>
              Up Next
            </Text>
            {upNextVideos.map((video: any) => (
              <TouchableOpacity
                key={video.id}
                activeOpacity={0.8}
                onPress={() => switchVideo(video)}
                style={{
                  flexDirection: 'row',
                  marginBottom: SPACING.sm,
                  borderRadius: RADIUS.lg,
                  backgroundColor: COLORS.cardBg,
                  borderWidth: 1,
                  borderColor: COLORS.cardBorder,
                  overflow: 'hidden',
                }}
              >
                <View style={{ width: 120, height: 72 }}>
                  <Image
                    source={{ uri: video.thumbnail_url }}
                    style={{ width: 120, height: 72, backgroundColor: 'rgba(50,16,252,0.15)' }}
                    resizeMode="cover"
                  />
                  <View style={{ position: 'absolute', top: 0, left: 0, width: 120, height: 72, justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(50,16,252,0.6)', justifyContent: 'center', alignItems: 'center' }}>
                      <Ionicons name="play" size={14} color="#fff" style={{ marginLeft: 1 }} />
                    </View>
                  </View>
                  {video.duration_minutes > 0 && (
                    <View style={{ position: 'absolute', bottom: 3, right: 3, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3 }}>
                      <Text style={{ color: '#fff', fontSize: 9, fontWeight: '600' }}>{formatDuration(video.duration_minutes)}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flex: 1, padding: SPACING.sm, justifyContent: 'center' }}>
                  <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600', lineHeight: 16 }} numberOfLines={2}>
                    {video.title}
                  </Text>
                  {video.speaker_name && (
                    <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 2 }}>{video.speaker_name}</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
