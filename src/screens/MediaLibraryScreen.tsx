import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, SearchBar, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function MediaLibraryScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterType, setFilterType] = React.useState('all');

  const { data: mediaFiles = [], isLoading } = useQuery({
    queryKey: ['media-files'],
    queryFn: () => base44.entities.MediaFile.list('-created_date', 100),
  });

  if (isLoading) return <LoadingScreen message="Loading Media..." />;

  const TYPES = ['all', 'image', 'video', 'document'];

  const filteredMedia = mediaFiles.filter((m: any) => {
    const matchesSearch = !searchQuery || m.name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || m.file_type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Media Library" onBack={() => navigation.goBack()} />

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search media..." />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: SPACING.md, marginBottom: SPACING.lg }}>
        {TYPES.map((type) => (
          <TouchableOpacity
            key={type}
            onPress={() => setFilterType(type)}
            style={{
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              borderRadius: RADIUS.full,
              backgroundColor: filterType === type ? COLORS.primary : COLORS.primary + '30',
              marginRight: SPACING.sm,
            }}
          >
            <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{type}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {filteredMedia.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="folder" size={48} color={COLORS.textSecondary} style={{ marginBottom: SPACING.md }} />
          <Text style={{ color: COLORS.white, fontSize: 16 }}>No media files</Text>
        </Card>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
          {filteredMedia.map((media: any) => (
            <TouchableOpacity
              key={media.id}
              onPress={() => media.url && Linking.openURL(media.url)}
              style={{ width: '48%' }}
            >
              <Card style={{ overflow: 'hidden' }}>
                {media.thumbnail_url || media.url ? (
                  <Image
                    source={{ uri: media.thumbnail_url || media.url }}
                    style={{ width: '100%', height: 120 }}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={{ width: '100%', height: 120, backgroundColor: COLORS.cardBg, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="document" size={32} color={COLORS.textMuted} />
                  </View>
                )}
                <View style={{ padding: SPACING.sm }}>
                  <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
                    {media.name || 'Untitled'}
                  </Text>
                  {media.file_type && (
                    <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 2, textTransform: 'uppercase' }}>
                      {media.file_type}
                    </Text>
                  )}
                </View>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
