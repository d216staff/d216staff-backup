import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen, SearchBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const HERO_IMG = require('../../assets/community-event.png');
const FALLBACK_ARTICLE = require('../../assets/hero-event-2.jpg');
const { width: SCREEN_W } = Dimensions.get('window');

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
              <TouchableOpacity
                key={article.id}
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
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}
