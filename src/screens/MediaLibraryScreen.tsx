import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image, Alert, Modal, Linking,
  RefreshControl, ImageBackground, Dimensions, ActivityIndicator,
} from 'react-native';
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
import { HeaderBack, SearchBar, LoadingScreen, StatsCard } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const HERO_IMG = require('../../assets/hero-event-2.jpg');
const { width: SCREEN_W } = Dimensions.get('window');

const EMPTY_FORM = { name: '', file_type: 'image', category: '', tags: '', description: '', url: '', thumbnail_url: '' };
const FILE_TYPES = ['image', 'video', 'document', 'audio'];
const CATEGORIES = ['events', 'articles', 'products', 'branding', 'social', 'community', 'other'];

export default function MediaLibraryScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingMedia, setEditingMedia] = useState<any>(null);
  const [mediaForm, setMediaForm] = useState({ ...EMPTY_FORM });
  const [uploading, setUploading] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<any>(null);
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  const { data: mediaFiles = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['media-files'],
    queryFn: () => base44.entities.MediaFile.list('-created_date', 200),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      if (editingMedia) return base44.entities.MediaFile.update(editingMedia.id, data);
      return base44.entities.MediaFile.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media-files'] });
      setShowForm(false);
      setEditingMedia(null);
      setMediaForm({ ...EMPTY_FORM });
      Alert.alert(editingMedia ? 'Media updated!' : 'Media added!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => base44.entities.MediaFile.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media-files'] });
      setSelectedMedia(null);
      Alert.alert('Deleted');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant photo library access.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: false,
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setUploading(true);
      try {
        const ext = asset.uri.split('.').pop() || 'jpg';
        const fileName = `media/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const resp = await fetch(asset.uri);
        const blob = await resp.blob();
        const { data, error } = await supabase.storage.from('media').upload(fileName, blob, {
          contentType: asset.mimeType || `image/${ext}`,
          upsert: true,
        });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from('media').getPublicUrl(fileName);
        const publicUrl = urlData.publicUrl;
        setMediaForm((f) => ({
          ...f,
          url: publicUrl,
          thumbnail_url: publicUrl,
          file_type: asset.type === 'video' ? 'video' : 'image',
          name: f.name || fileName.split('/').pop() || 'Uploaded file',
        }));
        Alert.alert('Upload complete', 'Image uploaded successfully.');
      } catch (err: any) {
        Alert.alert('Upload failed', err.message || 'Could not upload file');
      } finally {
        setUploading(false);
      }
    }
  };

  const openEdit = (media: any) => {
    setEditingMedia(media);
    setMediaForm({
      name: media.name || '',
      file_type: media.file_type || 'image',
      category: media.category || '',
      tags: media.tags || '',
      description: media.description || '',
      url: media.url || '',
      thumbnail_url: media.thumbnail_url || '',
    });
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingMedia(null);
    setMediaForm({ ...EMPTY_FORM });
    setShowForm(true);
  };

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['media-files'] });
  }, [queryClient]);

  if (isLoading) return <LoadingScreen message="Loading Media..." />;

  const TYPES = ['all', ...FILE_TYPES];
  const filteredMedia = mediaFiles.filter((m: any) => {
    const matchesSearch = !searchQuery || m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.tags?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || m.file_type === filterType;
    return matchesSearch && matchesType;
  });

  const stats = {
    total: mediaFiles.length,
    images: mediaFiles.filter((m: any) => m.file_type === 'image').length,
    videos: mediaFiles.filter((m: any) => m.file_type === 'video').length,
    docs: mediaFiles.filter((m: any) => m.file_type === 'document').length,
  };

  const updateField = (key: string, val: any) => setMediaForm((f) => ({ ...f, [key]: val }));

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Hero */}
      <ImageBackground source={HERO_IMG} style={{ height: 150 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.3)', 'rgba(50,16,252,0.3)', 'rgba(32,18,77,1)']}
          style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Icon name="folder" size={22} color={COLORS.primary} />
            <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: '800' }}>Media Library</Text>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12 }}>
            {stats.total} files · {stats.images} images · {stats.videos} videos
          </Text>
        </LinearGradient>
      </ImageBackground>

      <ScrollView
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} tintColor={COLORS.primary} />}
      >
        <HeaderBack title="" onBack={() => navigation.goBack()} />

        {/* Admin actions */}
        {isAdmin && (
          <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md }}>
            <Button title="+ Upload Media" onPress={openCreate} style={{ flex: 1 }} />
            <Button title="Add from URL" variant="outline" onPress={() => { openCreate(); }} style={{ flex: 1 }} />
          </View>
        )}

        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search media..." />

        {/* Filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: SPACING.md, marginBottom: SPACING.lg }}>
          {TYPES.map((type) => (
            <TouchableOpacity
              key={type}
              onPress={() => setFilterType(type)}
              style={{
                paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
                borderRadius: RADIUS.full,
                backgroundColor: filterType === type ? COLORS.primary : COLORS.primary + '20',
                marginRight: SPACING.sm,
              }}
            >
              <Text style={{ color: COLORS.white, textTransform: 'capitalize', fontSize: 13 }}>{type}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Grid */}
        {filteredMedia.length === 0 ? (
          <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
            <Icon name="folder" size={48} color={COLORS.textSecondary} style={{ marginBottom: SPACING.md }} />
            <Text style={{ color: COLORS.white, fontSize: 16 }}>No media files found</Text>
            {isAdmin && (
              <Button title="Upload First File" onPress={openCreate} style={{ marginTop: SPACING.md }} />
            )}
          </Card>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
            {filteredMedia.map((media: any) => (
              <TouchableOpacity
                key={media.id}
                onPress={() => setSelectedMedia(media)}
                style={{ width: (SCREEN_W - SPACING.lg * 2 - SPACING.sm) / 2 }}
                activeOpacity={0.8}
              >
                <View style={{ borderRadius: RADIUS.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(50,16,252,0.15)', ...SHADOWS.sm }}>
                  {(media.thumbnail_url || media.url) && media.file_type !== 'document' ? (
                    <ImageBackground
                      source={{ uri: media.thumbnail_url || media.url }}
                      style={{ height: 120 }}
                      imageStyle={{ resizeMode: 'cover' }}
                    >
                      <LinearGradient
                        colors={['transparent', 'rgba(13,6,40,0.8)']}
                        style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.xs }}
                      >
                        {media.file_type === 'video' && (
                          <View style={{ position: 'absolute', top: '50%', left: '50%', marginTop: -16, marginLeft: -16,
                            width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(50,16,252,0.8)',
                            alignItems: 'center', justifyContent: 'center' }}>
                            <View style={{ width: 0, height: 0, borderLeftWidth: 10, borderTopWidth: 6, borderBottomWidth: 6,
                              borderLeftColor: COLORS.white, borderTopColor: 'transparent', borderBottomColor: 'transparent', marginLeft: 2 }} />
                          </View>
                        )}
                        <Badge color={media.file_type === 'image' ? COLORS.success : media.file_type === 'video' ? COLORS.primary : COLORS.warning}>
                          {media.file_type}
                        </Badge>
                      </LinearGradient>
                    </ImageBackground>
                  ) : (
                    <View style={{ height: 120, backgroundColor: COLORS.cardBg, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name={media.file_type === 'document' ? 'document' : 'musical-notes'} size={32} color={COLORS.textMuted} />
                      <Badge color={COLORS.warning} style={{ marginTop: SPACING.xs }}>{media.file_type || 'file'}</Badge>
                    </View>
                  )}
                  <View style={{ backgroundColor: COLORS.cardBg, padding: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
                      {media.name || 'Untitled'}
                    </Text>
                    {media.category && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 2 }}>{media.category}</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* ── Detail / Preview Modal ── */}
      <Modal visible={!!selectedMedia} animationType="fade" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: 40 }}>
            {selectedMedia && (
              <View>
                {(selectedMedia.thumbnail_url || selectedMedia.url) && selectedMedia.file_type !== 'document' ? (
                  <Image
                    source={{ uri: selectedMedia.url || selectedMedia.thumbnail_url }}
                    style={{ width: '100%', height: 280, borderRadius: RADIUS.xl }}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="document" size={64} color={COLORS.textMuted} />
                  </View>
                )}
                <Card style={{ marginTop: SPACING.lg, padding: SPACING.lg }}>
                  <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700', marginBottom: SPACING.sm }}>
                    {selectedMedia.name || 'Untitled'}
                  </Text>
                  {selectedMedia.description && (
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.sm, lineHeight: 19 }}>
                      {selectedMedia.description}
                    </Text>
                  )}
                  <View style={{ flexDirection: 'row', gap: SPACING.sm, flexWrap: 'wrap', marginBottom: SPACING.md }}>
                    {selectedMedia.file_type && <Badge color={COLORS.primary}>{selectedMedia.file_type}</Badge>}
                    {selectedMedia.category && <Badge color={COLORS.secondary}>{selectedMedia.category}</Badge>}
                  </View>
                  {selectedMedia.url && (
                    <TouchableOpacity onPress={() => Linking.openURL(selectedMedia.url)}>
                      <Text style={{ color: COLORS.primary, fontSize: 12, marginBottom: SPACING.sm }} numberOfLines={1}>
                        {selectedMedia.url}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {isAdmin && (
                    <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md }}>
                      <Button title="Edit" variant="outline" onPress={() => { setSelectedMedia(null); openEdit(selectedMedia); }} style={{ flex: 1 }} />
                      <Button title="Delete" variant="danger" onPress={() => {
                        Alert.alert('Delete Media', `Delete "${selectedMedia.name}"?`, [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(selectedMedia.id) },
                        ]);
                      }} style={{ flex: 1 }} />
                    </View>
                  )}
                </Card>
                <Button title="Close" variant="outline" onPress={() => setSelectedMedia(null)} style={{ marginTop: SPACING.md }} fullWidth />
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* ── Create / Edit Modal ── */}
      <Modal visible={showForm} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false}>
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingMedia ? 'Edit Media' : 'Add Media'}
              </Text>

              {/* Image picker */}
              <TouchableOpacity
                onPress={pickImage}
                style={{
                  height: 140, borderRadius: RADIUS.lg, borderWidth: 2, borderColor: COLORS.primary + '40',
                  borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center',
                  backgroundColor: COLORS.primary + '10', marginBottom: SPACING.lg, overflow: 'hidden',
                }}
              >
                {uploading ? (
                  <ActivityIndicator size="large" color={COLORS.primary} />
                ) : mediaForm.url ? (
                  <Image source={{ uri: mediaForm.url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <>
                    <Icon name="cloud-upload" size={36} color={COLORS.primary} />
                    <Text style={{ color: COLORS.primary, fontSize: 13, fontWeight: '600', marginTop: SPACING.sm }}>
                      Tap to pick from library
                    </Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>
                      or enter a URL below
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <Input label="Name *" value={mediaForm.name} onChangeText={(v: string) => updateField('name', v)} placeholder="File name" />
              <Input label="File URL" value={mediaForm.url} onChangeText={(v: string) => updateField('url', v)} placeholder="https://..." containerStyle={{ marginTop: SPACING.md }} />
              <Input label="Thumbnail URL" value={mediaForm.thumbnail_url} onChangeText={(v: string) => updateField('thumbnail_url', v)} placeholder="https://..." containerStyle={{ marginTop: SPACING.md }} />
              <Input label="Description" value={mediaForm.description} onChangeText={(v: string) => updateField('description', v)} multiline containerStyle={{ marginTop: SPACING.md }} />
              <Input label="Tags (comma-separated)" value={mediaForm.tags} onChangeText={(v: string) => updateField('tags', v)} placeholder="event, photo, 2025" containerStyle={{ marginTop: SPACING.md }} />

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>File Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {FILE_TYPES.map((t) => (
                  <TouchableOpacity key={t} onPress={() => updateField('file_type', t)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full,
                      backgroundColor: mediaForm.file_type === t ? COLORS.primary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {CATEGORIES.map((c) => (
                  <TouchableOpacity key={c} onPress={() => updateField('category', c)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full,
                      backgroundColor: mediaForm.category === c ? COLORS.secondary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingMedia(null); }} style={{ flex: 1 }} />
                <Button
                  title={editingMedia ? 'Update' : 'Save'}
                  onPress={() => {
                    if (!mediaForm.name) { Alert.alert('Error', 'Name is required'); return; }
                    saveMutation.mutate(mediaForm);
                  }}
                  loading={saveMutation.isPending}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
