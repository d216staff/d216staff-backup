import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Share } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

function CategoryBadge({ category }: { category?: string }) {
  if (!category) return null;
  const colorMap: Record<string, string> = {
    healing: '#8B5CF6', community: '#3B82F6', culture: '#F59E0B',
    research: '#10B981', science: '#06B6D4', policy: '#EF4444',
  };
  const color = colorMap[category] || COLORS.secondary;
  return (
    <View style={{ backgroundColor: color + '25', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, alignSelf: 'flex-start' }}>
      <Text style={{ color, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{category}</Text>
    </View>
  );
}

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

  const articleDate = article.published_date || article.created_date;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={{ padding: SPACING.lg, paddingBottom: 0 }}>
        <HeaderBack title="" onBack={() => navigation.goBack()} />
      </View>

      {article.cover_image_url && (
        <Image
          source={{ uri: article.cover_image_url }}
          style={{ width: '100%', height: 220, marginBottom: SPACING.lg }}
          resizeMode="cover"
        />
      )}

      <View style={{ paddingHorizontal: SPACING.lg }}>
        <CategoryBadge category={article.category} />

        <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: '800', marginTop: 8, lineHeight: 32, letterSpacing: -0.3 }}>
          {article.title}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, marginBottom: SPACING.lg, gap: 8 }}>
          {article.author_name && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.primary + '30', alignItems: 'center', justifyContent: 'center', marginRight: 6 }}>
                <Icon name="person" size={12} color={COLORS.secondary} />
              </View>
              <Text style={{ color: COLORS.secondary, fontSize: 13, fontWeight: '600' }}>{article.author_name}</Text>
            </View>
          )}
          {articleDate && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="calendar" size={12} color={COLORS.textMuted} style={{ marginRight: 4 }} />
              <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
                {format(new Date(articleDate), 'MMM d, yyyy')}
              </Text>
            </View>
          )}
        </View>

        {article.excerpt && (
          <Text style={{ color: COLORS.textSecondary, fontSize: 15, fontStyle: 'italic', lineHeight: 22, marginBottom: SPACING.lg, borderLeftWidth: 3, borderLeftColor: COLORS.primary, paddingLeft: SPACING.md }}>
            {article.excerpt}
          </Text>
        )}

        <Text style={{ color: COLORS.textSecondary, fontSize: 15, lineHeight: 24 }}>
          {article.content || 'No content available.'}
        </Text>

        {/* Tags */}
        {article.tags && Array.isArray(article.tags) && article.tags.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.xl }}>
            {article.tags.map((tag: string, i: number) => (
              <View key={i} style={{ backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.cardBorder, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>#{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
