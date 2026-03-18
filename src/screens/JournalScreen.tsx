import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { HeaderBack, LoadingScreen, SearchBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { LinearGradient } from 'expo-linear-gradient';
import { format } from 'date-fns';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'healing', label: 'Healing' },
  { key: 'community', label: 'Community' },
  { key: 'culture', label: 'Culture' },
  { key: 'research', label: 'Research' },
  { key: 'science', label: 'Science' },
  { key: 'policy', label: 'Policy' },
];

function CategoryBadge({ category }: { category?: string }) {
  if (!category) return null;
  const colorMap: Record<string, string> = {
    healing: '#8B5CF6',
    community: '#3B82F6',
    culture: '#F59E0B',
    research: '#10B981',
    science: '#06B6D4',
    policy: '#EF4444',
  };
  const color = colorMap[category] || COLORS.secondary;
  return (
    <View style={{ backgroundColor: color + '25', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, alignSelf: 'flex-start' }}>
      <Text style={{ color, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{category}</Text>
    </View>
  );
}

function formatArticleDate(article: any) {
  const d = article.published_date || article.created_date;
  if (!d) return '';
  try { return format(new Date(d), 'MMM d, yyyy'); } catch { return ''; }
}

export default function JournalScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('all');

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: () => base44.entities.Article.list('-published_date', 100),
  });

  if (isLoading) return <LoadingScreen message="Loading Journal..." />;

  const filtered = articles.filter((a: any) => {
    const matchesSearch = !searchQuery || a.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || a.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header */}
      <View style={{ padding: SPACING.lg, paddingBottom: 0 }}>
        <HeaderBack title="" onBack={() => navigation.goBack()} />
        <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 4 }}>
          DISTRICT216 JOURNAL
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.md }}>
          Stories, recaps & insights from the D216 community
        </Text>
      </View>

      {/* Category filter pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, gap: 8 }}>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              onPress={() => setSelectedCategory(cat.key)}
              style={{
                paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
                backgroundColor: active ? COLORS.primary : COLORS.cardBg,
                borderWidth: 1, borderColor: active ? COLORS.primary : COLORS.cardBorder,
              }}
            >
              <Text style={{ color: active ? COLORS.white : COLORS.textSecondary, fontSize: 12, fontWeight: active ? '700' : '500' }}>{cat.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Search */}
      <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.md }}>
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search articles..." />
      </View>

      {filtered.length === 0 ? (
        <View style={{ padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
            <Icon name="newspaper" size={48} color={COLORS.textSecondary} style={{ marginBottom: SPACING.md }} />
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }}>No articles found</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 4 }}>Try a different search or category</Text>
          </Card>
        </View>
      ) : (
        <View style={{ paddingHorizontal: SPACING.lg }}>
          {/* Featured article — large hero card */}
          {featured && (
            <TouchableOpacity
              onPress={() => navigation.navigate('ArticleView', { articleId: featured.id })}
              activeOpacity={0.85}
              style={{ marginBottom: SPACING.lg, borderRadius: RADIUS.lg, overflow: 'hidden' }}
            >
              <ImageBackground
                source={{ uri: featured.cover_image_url || 'https://images.squarespace-cdn.com/content/v1/6358d6a59bf5dc61aed102fb/1677825390528-0QX7IKJVTI7RQ7K33LZ0/D216_Launch_DSC02575.jpg' }}
                style={{ width: '100%', height: 280, justifyContent: 'flex-end' }}
                imageStyle={{ borderRadius: RADIUS.lg }}
              >
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.85)']}
                  style={{ padding: SPACING.lg, borderBottomLeftRadius: RADIUS.lg, borderBottomRightRadius: RADIUS.lg }}
                >
                  <CategoryBadge category={featured.category} />
                  <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: '800', marginTop: 6, lineHeight: 26 }} numberOfLines={3}>
                    {featured.title}
                  </Text>
                  {featured.excerpt && (
                    <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 4 }} numberOfLines={2}>
                      {featured.excerpt}
                    </Text>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 }}>
                    {featured.author_name && (
                      <Text style={{ color: COLORS.secondary, fontSize: 11, fontWeight: '600' }}>{featured.author_name}</Text>
                    )}
                    <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>{formatArticleDate(featured)}</Text>
                  </View>
                </LinearGradient>
              </ImageBackground>
            </TouchableOpacity>
          )}

          {/* Article list */}
          {rest.map((article: any) => (
            <TouchableOpacity
              key={article.id}
              onPress={() => navigation.navigate('ArticleView', { articleId: article.id })}
              activeOpacity={0.85}
              style={{ marginBottom: SPACING.md }}
            >
              <Card style={{ overflow: 'hidden', padding: 0 }}>
                <View style={{ flexDirection: 'row' }}>
                  {/* Thumbnail */}
                  {article.cover_image_url ? (
                    <Image
                      source={{ uri: article.cover_image_url }}
                      style={{ width: 110, height: 110, borderTopLeftRadius: RADIUS.lg, borderBottomLeftRadius: RADIUS.lg }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={{ width: 110, height: 110, backgroundColor: COLORS.primary + '15', borderTopLeftRadius: RADIUS.lg, borderBottomLeftRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="newspaper" size={28} color={COLORS.primary + '60'} />
                    </View>
                  )}
                  {/* Content */}
                  <View style={{ flex: 1, padding: SPACING.sm, justifyContent: 'center' }}>
                    <CategoryBadge category={article.category} />
                    <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700', marginTop: 4, lineHeight: 19 }} numberOfLines={2}>
                      {article.title}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 }}>
                      {article.author_name && (
                        <Text style={{ color: COLORS.secondary, fontSize: 10, fontWeight: '600' }}>{article.author_name}</Text>
                      )}
                      <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>{formatArticleDate(article)}</Text>
                    </View>
                    <Text style={{ color: COLORS.secondary, fontSize: 11, fontWeight: '600', marginTop: 6 }}>Read More →</Text>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
