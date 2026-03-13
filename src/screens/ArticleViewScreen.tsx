import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const FALLBACK_HERO = require('../../assets/community-event.png');

export default function ArticleViewScreen({ route, navigation }: any) {
  const articleId = route?.params?.articleId;
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  const { data: article, isLoading } = useQuery({
    queryKey: ['article', articleId],
    queryFn: () => base44.entities.Article.get(articleId),
    enabled: !!articleId,
  });

  if (isLoading) return <LoadingScreen message="Loading article..." />;

  if (!article) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Article" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Text style={{ color: COLORS.white, fontSize: 16 }}>Article not found</Text>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Hero image with gradient */}
      <ImageBackground
        source={article.image_url ? { uri: article.image_url } : FALLBACK_HERO}
        style={{ height: 240 }}
        imageStyle={{ resizeMode: 'cover' }}
      >
        <LinearGradient
          colors={['rgba(13,6,40,0.3)', 'rgba(13,6,40,0.7)', 'rgba(32,18,77,1)']}
          style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.lg }}
        >
          {article.category && (
            <Badge color={COLORS.primaryLight} style={{ alignSelf: 'flex-start', marginBottom: SPACING.sm }}>
              {article.category}
            </Badge>
          )}
          <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: 'bold', lineHeight: 30 }}>
            {article.title}
          </Text>
          <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm }}>
            {article.author && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="person" size={12} color={COLORS.secondary} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.secondary, fontSize: 13 }}>By {article.author}</Text>
              </View>
            )}
            {article.created_date && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="calendar" size={12} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
                  {format(new Date(article.created_date), 'MMM d, yyyy')}
                </Text>
              </View>
            )}
          </View>
        </LinearGradient>
      </ImageBackground>

      <View style={{ padding: SPACING.lg }}>
        <HeaderBack title="" onBack={() => navigation.goBack()} />

        <Text style={{ color: COLORS.textSecondary, fontSize: 15, lineHeight: 24 }}>
          {article.content || article.body || article.description || 'No content available.'}
        </Text>
      </View>

      {/* Admin FAB */}
      {isAdmin && (
        <View style={{ position: 'absolute', bottom: 24, right: 20, gap: 12, alignItems: 'flex-end' }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Journal', { editArticleId: article.id })}
            style={{
              flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary,
              paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24,
              shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
            }}
          >
            <Icon name="edit" size={16} color={COLORS.white} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 13 }}>Edit Article</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              Alert.alert('Delete Article', `Delete "${article.title}"?`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: async () => {
                  try {
                    await base44.entities.Article.delete(article.id);
                    queryClient.invalidateQueries({ queryKey: ['articles'] });
                    Alert.alert('Deleted');
                    navigation.goBack();
                  } catch (err: any) { Alert.alert('Error', err.message); }
                }},
              ]);
            }}
            style={{
              flexDirection: 'row', alignItems: 'center', backgroundColor: '#ef4444',
              paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24,
              shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
            }}
          >
            <Icon name="trash-2" size={16} color={COLORS.white} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 13 }}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}
