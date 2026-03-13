import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, Dimensions, Alert, Modal, ActivityIndicator } from 'react-native';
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
import { HeaderBack, LoadingScreen, SearchBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const HERO_IMG = require('../../assets/community-event.png');
const FALLBACK_ARTICLE = require('../../assets/hero-event-2.jpg');
const { width: SCREEN_W } = Dimensions.get('window');

const EMPTY_FORM = { title: '', content: '', excerpt: '', category: '', author: '', image_url: '', tags: '', status: 'published' };
const ARTICLE_CATEGORIES = ['news', 'culture', 'wellness', 'science', 'policy', 'community', 'events', 'opinion', 'other'];

export default function JournalScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingArticle, setEditingArticle] = useState<any>(null);
  const [articleForm, setArticleForm] = useState({ ...EMPTY_FORM });
  const [uploading, setUploading] = useState(false);
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: () => base44.entities.Article.list('-created_date', 50),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      if (editingArticle) return base44.entities.Article.update(editingArticle.id, data);
      return base44.entities.Article.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setShowForm(false); setEditingArticle(null); setArticleForm({ ...EMPTY_FORM });
      Alert.alert(editingArticle ? 'Article updated!' : 'Article created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Article.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['articles'] }); Alert.alert('Article deleted'); },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const openEdit = (article: any) => {
    setEditingArticle(article);
    setArticleForm({
      title: article.title || '', content: article.content || '', excerpt: article.excerpt || '',
      category: article.category || '', author: article.author || '', image_url: article.image_url || '',
      tags: article.tags || '', status: article.status || 'published',
    });
    setShowForm(true);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!result.canceled && result.assets[0]) {
      setUploading(true);
      try {
        const asset = result.assets[0];
        const ext = asset.uri.split('.').pop() || 'jpg';
        const fileName = `articles/${Date.now()}.${ext}`;
        const resp = await fetch(asset.uri);
        const blob = await resp.blob();
        await supabase.storage.from('media').upload(fileName, blob, { contentType: `image/${ext}`, upsert: true });
        const { data } = supabase.storage.from('media').getPublicUrl(fileName);
        setArticleForm((f) => ({ ...f, image_url: data.publicUrl }));
      } catch (err: any) { Alert.alert('Upload failed', err.message); }
      finally { setUploading(false); }
    }
  };

  const updateField = (key: string, val: any) => setArticleForm((f) => ({ ...f, [key]: val }));

  if (isLoading) return <LoadingScreen message="Loading Journal..." />;

  const filteredArticles = articles.filter((a: any) =>
    !searchQuery || a.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Featured article = first one
  const featured = filteredArticles[0];
  const rest = filteredArticles.slice(1);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Hero banner */}
      <ImageBackground source={HERO_IMG} style={{ height: 150 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.4)', 'rgba(13,6,40,0.9)']}
          style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg }}
        >
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold' }}>Journal</Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>
            Articles, stories & updates from the D216 community
          </Text>
        </LinearGradient>
      </ImageBackground>

      <View style={{ padding: SPACING.lg, paddingTop: SPACING.md }}>
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search articles..." />

        {/* Admin create button */}
        {isAdmin && (
          <Button title="+ New Article" onPress={() => { setEditingArticle(null); setArticleForm({ ...EMPTY_FORM }); setShowForm(true); }}
            style={{ marginTop: SPACING.sm, marginBottom: SPACING.sm }} fullWidth />
        )}

        {filteredArticles.length === 0 ? (
          <Card style={{ padding: SPACING.xl, alignItems: 'center', marginTop: SPACING.xl }}>
            <Icon name="newspaper" size={48} color={COLORS.textSecondary} style={{ marginBottom: SPACING.md }} />
            <Text style={{ color: COLORS.white, fontSize: 16 }}>No articles found</Text>
          </Card>
        ) : (
          <>
            {/* Featured article — large image card */}
            {featured && (
              <TouchableOpacity
                onPress={() => navigation.navigate('ArticleView', { articleId: featured.id })}
                style={{ marginBottom: SPACING.lg }}
                activeOpacity={0.8}
              >
                <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.md, borderWidth: 1, borderColor: 'rgba(50,16,252,0.2)' }}>
                  <ImageBackground
                    source={featured.image_url ? { uri: featured.image_url } : FALLBACK_ARTICLE}
                    style={{ height: 200 }}
                    imageStyle={{ resizeMode: 'cover' }}
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(13,6,40,0.9)']}
                      style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
                    >
                      {featured.category && (
                        <Badge color={COLORS.primaryLight} style={{ alignSelf: 'flex-start', marginBottom: SPACING.xs }}>
                          {featured.category}
                        </Badge>
                      )}
                      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700' }} numberOfLines={2}>
                        {featured.title}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xs }}>
                        {featured.author && (
                          <Text style={{ color: COLORS.secondary, fontSize: 12 }}>{featured.author}</Text>
                        )}
                        {featured.created_date && (
                          <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
                            {format(new Date(featured.created_date), 'MMM d, yyyy')}
                          </Text>
                        )}
                      </View>
                    </LinearGradient>
                  </ImageBackground>
                </View>
              </TouchableOpacity>
            )}

            {/* Rest — smaller image cards */}
            {rest.map((article: any) => (
              <React.Fragment key={article.id}>
              <TouchableOpacity
                onPress={() => navigation.navigate('ArticleView', { articleId: article.id })}
                style={{ marginBottom: SPACING.md }}
                activeOpacity={0.8}
              >
                <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.sm, borderWidth: 1, borderColor: 'rgba(50,16,252,0.15)' }}>
                  <ImageBackground
                    source={article.image_url ? { uri: article.image_url } : FALLBACK_ARTICLE}
                    style={{ height: 140 }}
                    imageStyle={{ resizeMode: 'cover' }}
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(13,6,40,0.9)']}
                      style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
                    >
                      {article.category && (
                        <Badge color={COLORS.primaryLight} style={{ alignSelf: 'flex-start', marginBottom: SPACING.xs }}>
                          {article.category}
                        </Badge>
                      )}
                    </LinearGradient>
                  </ImageBackground>
                  <View style={{ backgroundColor: COLORS.cardBg, padding: SPACING.md }}>
                    <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '700', marginBottom: 3 }} numberOfLines={2}>
                      {article.title}
                    </Text>
                    {article.description && (
                      <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginBottom: 4 }} numberOfLines={2}>
                        {article.description}
                      </Text>
                    )}
                    <View style={{ flexDirection: 'row', gap: SPACING.md }}>
                      {article.author && (
                        <Text style={{ color: COLORS.secondary, fontSize: 11 }}>{article.author}</Text>
                      )}
                      {article.created_date && (
                        <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                          {format(new Date(article.created_date), 'MMM d, yyyy')}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
              {isAdmin && (
                <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: -SPACING.xs, marginBottom: SPACING.sm }}>
                  <TouchableOpacity onPress={() => openEdit(article)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8 }}>
                    <Icon name="edit" size={12} color={COLORS.secondary} /><Text style={{ color: COLORS.secondary, fontSize: 11 }}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => Alert.alert('Delete Article', `Delete "${article.title}"?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(article.id) },
                  ])} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8 }}>
                    <Icon name="trash" size={12} color={COLORS.error} /><Text style={{ color: COLORS.error, fontSize: 11 }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
              </React.Fragment>
            ))}
          </>
        )}
      </View>

      {/* ── Article CRUD Modal ── */}
      <Modal visible={showForm} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false}>
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingArticle ? 'Edit Article' : 'New Article'}
              </Text>

              {/* Image picker area */}
              <TouchableOpacity onPress={pickImage}
                style={{ height: 120, borderRadius: RADIUS.lg, borderWidth: 2, borderColor: COLORS.primary + '40', borderStyle: 'dashed',
                  alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary + '10', marginBottom: SPACING.lg, overflow: 'hidden' }}>
                {uploading ? <ActivityIndicator size="large" color={COLORS.primary} /> :
                  articleForm.image_url ? <Image source={{ uri: articleForm.image_url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> :
                  <><Icon name="image" size={32} color={COLORS.primary} /><Text style={{ color: COLORS.primary, fontSize: 12, marginTop: 4 }}>Tap to add cover image</Text></>
                }
              </TouchableOpacity>

              <Input label="Title *" value={articleForm.title} onChangeText={(v: string) => updateField('title', v)} />
              <Input label="Author" value={articleForm.author} onChangeText={(v: string) => updateField('author', v)} containerStyle={{ marginTop: SPACING.md }} />
              <Input label="Excerpt" value={articleForm.excerpt} onChangeText={(v: string) => updateField('excerpt', v)} multiline containerStyle={{ marginTop: SPACING.md }} />
              <Input label="Content (Markdown)" value={articleForm.content} onChangeText={(v: string) => updateField('content', v)} multiline
                style={{ minHeight: 120 }} containerStyle={{ marginTop: SPACING.md }} />
              <Input label="Image URL" value={articleForm.image_url} onChangeText={(v: string) => updateField('image_url', v)} containerStyle={{ marginTop: SPACING.md }} />
              <Input label="Tags (comma-separated)" value={articleForm.tags} onChangeText={(v: string) => updateField('tags', v)} containerStyle={{ marginTop: SPACING.md }} />

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {ARTICLE_CATEGORIES.map((c) => (
                  <TouchableOpacity key={c} onPress={() => updateField('category', c)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full,
                      backgroundColor: articleForm.category === c ? COLORS.secondary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingArticle(null); }} style={{ flex: 1 }} />
                <Button title={editingArticle ? 'Update' : 'Publish'} onPress={() => {
                  if (!articleForm.title) { Alert.alert('Error', 'Title is required'); return; }
                  saveMutation.mutate(articleForm);
                }} loading={saveMutation.isPending} style={{ flex: 1 }} />
              </View>
            </Card>
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}
