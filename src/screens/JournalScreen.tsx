import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { HeaderBack, LoadingScreen, SearchBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function JournalScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = React.useState('');

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: () => base44.entities.Article.list('-created_date', 50),
  });

  if (isLoading) return <LoadingScreen message="Loading Journal..." />;

  const filteredArticles = articles.filter((a: any) =>
    !searchQuery || a.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Journal" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.lg }}>
        Articles, stories, and updates from the D216 community
      </Text>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search articles..." />

      {filteredArticles.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center', marginTop: SPACING.xl }}>
          <Icon name="newspaper" size={48} color={COLORS.textSecondary} style={{ marginBottom: SPACING.md }} />
          <Text style={{ color: COLORS.white, fontSize: 16 }}>No articles found</Text>
        </Card>
      ) : (
        filteredArticles.map((article: any) => (
          <TouchableOpacity
            key={article.id}
            onPress={() => navigation.navigate('ArticleView', { articleId: article.id })}
            style={{ marginBottom: SPACING.md }}
          >
            <Card style={{ overflow: 'hidden' }}>
              {article.image_url && (
                <Image
                  source={{ uri: article.image_url }}
                  style={{ width: '100%', height: 150 }}
                  resizeMode="cover"
                />
              )}
              <View style={{ padding: SPACING.md }}>
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{article.title}</Text>
                {article.description && (
                  <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }} numberOfLines={2}>
                    {article.description}
                  </Text>
                )}
                <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm }}>
                  {article.author && (
                    <Text style={{ color: COLORS.secondary, fontSize: 12 }}>{article.author}</Text>
                  )}
                  {article.created_date && (
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
                      {format(new Date(article.created_date), 'MMM d, yyyy')}
                    </Text>
                  )}
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}
