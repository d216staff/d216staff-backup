import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, Linking, RefreshControl, Dimensions, Alert, Modal, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44, supabase } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const HERO_IMG = require('../../assets/hero-event-1.jpg');
const FALLBACK_THUMB = require('../../assets/hero-event-3.jpg');
const { width: SCREEN_W } = Dimensions.get('window');

const EMPTY_FORM = { title: '', url: '', thumbnail_url: '', description: '', category: '', speaker_name: '', duration_minutes: '' };
const VIDEO_CATEGORIES = ['Change Your Lens', 'panels', 'interviews', 'workshops', 'events', 'community', 'other'];

export default function VideosScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState<any>(null);
  const [videoForm, setVideoForm] = useState({ ...EMPTY_FORM });
  const [uploading, setUploading] = useState(false);
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  const { data: videos = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['videos'],
    queryFn: () => base44.entities.Video.list('-created_date', 50),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      const payload = { ...data };
      if (payload.duration_minutes) payload.duration_minutes = parseInt(payload.duration_minutes, 10);
      if (editingVideo) return base44.entities.Video.update(editingVideo.id, payload);
      return base44.entities.Video.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setShowForm(false); setEditingVideo(null); setVideoForm({ ...EMPTY_FORM });
      Alert.alert(editingVideo ? 'Video updated!' : 'Video added!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Video.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['videos'] }); Alert.alert('Video deleted'); },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const openEdit = (video: any) => {
    setEditingVideo(video);
    setVideoForm({
      title: video.title || '', url: video.url || '', thumbnail_url: video.thumbnail_url || '',
      description: video.description || '', category: video.category || '',
      speaker_name: video.speaker_name || '', duration_minutes: video.duration_minutes ? String(video.duration_minutes) : '',
    });
    setShowForm(true);
  };

  const pickThumbnail = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!result.canceled && result.assets[0]) {
      setUploading(true);
      try {
        const asset = result.assets[0];
        const ext = asset.uri.split('.').pop() || 'jpg';
        const fileName = `videos/${Date.now()}.${ext}`;
        const resp = await fetch(asset.uri);
        const blob = await resp.blob();
        await supabase.storage.from('media').upload(fileName, blob, { contentType: `image/${ext}`, upsert: true });
        const { data } = supabase.storage.from('media').getPublicUrl(fileName);
        setVideoForm((f) => ({ ...f, thumbnail_url: data.publicUrl }));
      } catch (err: any) { Alert.alert('Upload failed', err.message); }
      finally { setUploading(false); }
    }
  };

  const updateField = (key: string, val: any) => setVideoForm((f) => ({ ...f, [key]: val }));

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
        {/* Admin: Add Video button */}
        {isAdmin && (
          <Button
            title="+ Add Video"
            onPress={() => { setEditingVideo(null); setVideoForm({ ...EMPTY_FORM }); setShowForm(true); }}
            style={{ marginBottom: SPACING.md }}
          />
        )}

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
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    {video.category ? <Badge color={COLORS.primaryLight}>{video.category}</Badge> : <View />}
                    {isAdmin && (
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity onPress={(e) => { e.stopPropagation?.(); openEdit(video); }}
                          style={{ backgroundColor: 'rgba(50,16,252,0.3)', borderRadius: 8, padding: 6 }}>
                          <Icon name="edit" size={14} color={COLORS.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={(e) => {
                          e.stopPropagation?.();
                          Alert.alert('Delete Video', `Delete "${video.title}"?`, [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(video.id) },
                          ]);
                        }}
                          style={{ backgroundColor: 'rgba(239,68,68,0.2)', borderRadius: 8, padding: 6 }}>
                          <Icon name="trash-2" size={14} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* CRUD Modal */}
      <Modal visible={showForm} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: COLORS.cardBg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' }}>
            <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
                <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
                  {editingVideo ? 'Edit Video' : 'New Video'}
                </Text>
                <TouchableOpacity onPress={() => { setShowForm(false); setEditingVideo(null); }}>
                  <Icon name="x" size={24} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Thumbnail picker */}
              <TouchableOpacity onPress={pickThumbnail} disabled={uploading}
                style={{
                  height: 160, borderRadius: RADIUS.lg, overflow: 'hidden', marginBottom: SPACING.md,
                  backgroundColor: 'rgba(50,16,252,0.1)', alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1, borderColor: 'rgba(50,16,252,0.3)', borderStyle: 'dashed',
                }}>
                {uploading ? (
                  <ActivityIndicator color={COLORS.primary} />
                ) : videoForm.thumbnail_url ? (
                  <Image source={{ uri: videoForm.thumbnail_url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Icon name="image" size={32} color={COLORS.primary} />
                    <Text style={{ color: COLORS.primary, fontSize: 12, marginTop: 6 }}>Tap to add thumbnail</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Input label="Title *" value={videoForm.title} onChangeText={(v: string) => updateField('title', v)} placeholder="Video title" />
              <Input label="Video URL" value={videoForm.url} onChangeText={(v: string) => updateField('url', v)} placeholder="https://youtube.com/..." />
              <Input label="Thumbnail URL" value={videoForm.thumbnail_url} onChangeText={(v: string) => updateField('thumbnail_url', v)} placeholder="https://..." />
              <Input label="Speaker / Host" value={videoForm.speaker_name} onChangeText={(v: string) => updateField('speaker_name', v)} placeholder="Speaker name" />
              <Input label="Duration (min)" value={videoForm.duration_minutes} onChangeText={(v: string) => updateField('duration_minutes', v)} placeholder="30" keyboardType="numeric" />
              <Input label="Description" value={videoForm.description} onChangeText={(v: string) => updateField('description', v)} placeholder="Brief description..." multiline numberOfLines={3} />

              {/* Category chips */}
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginBottom: 6, marginTop: 4 }}>Category</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.md }}>
                {VIDEO_CATEGORIES.map((cat) => (
                  <TouchableOpacity key={cat} onPress={() => updateField('category', cat)}
                    style={{
                      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
                      backgroundColor: videoForm.category === cat ? COLORS.primary : 'rgba(255,255,255,0.08)',
                    }}>
                    <Text style={{ color: videoForm.category === cat ? COLORS.white : COLORS.textSecondary, fontSize: 12, textTransform: 'capitalize' }}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Button
                title={saveMutation.isPending ? 'Saving...' : editingVideo ? 'Save Changes' : 'Add Video'}
                onPress={() => saveMutation.mutate(videoForm)}
                disabled={!videoForm.title || saveMutation.isPending}
                style={{ marginTop: SPACING.sm }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
