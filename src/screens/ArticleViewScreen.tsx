import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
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
    </ScrollView>
  );
}
