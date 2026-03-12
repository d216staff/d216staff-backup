import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { format } from 'date-fns';

export default function ArticleViewScreen({ route, navigation }: any) {
  const articleId = route?.params?.articleId;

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
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Article" onBack={() => navigation.goBack()} />

      {article.image_url && (
        <Image
          source={{ uri: article.image_url }}
          style={{ width: '100%', height: 200, borderRadius: RADIUS.lg, marginBottom: SPACING.lg }}
          resizeMode="cover"
        />
      )}

      <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: 'bold', marginBottom: SPACING.sm }}>
        {article.title}
      </Text>

      <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.xl }}>
        {article.author && (
          <Text style={{ color: COLORS.secondary, fontSize: 13 }}>By {article.author}</Text>
        )}
        {article.created_date && (
          <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
            {format(new Date(article.created_date), 'MMM d, yyyy')}
          </Text>
        )}
      </View>

      <Text style={{ color: COLORS.textSecondary, fontSize: 15, lineHeight: 24 }}>
        {article.content || article.body || article.description || 'No content available.'}
      </Text>
    </ScrollView>
  );
}
