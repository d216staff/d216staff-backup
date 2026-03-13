import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { SearchBar, TabBar, EmptyState } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function EventsScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming');
  const [filterType, setFilterType] = useState('all');

  const { data: events = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list('-date', 100),
  });

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: COLORS.textSecondary, fontSize: 16 }}>Loading events...</Text>
      </View>
    );
  }

  const now = new Date();
  const upcomingEvents = events.filter((e: any) => new Date(e.date) >= now);
  const pastEvents = events.filter((e: any) => new Date(e.date) < now);

  const filterEvents = (list: any[]) => {
    return list.filter((e: any) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!e.title?.toLowerCase().includes(q) && !e.location?.toLowerCase().includes(q)) return false;
      }
      if (filterType !== 'all' && e.event_type !== filterType) return false;
      return true;
    });
  };

  const displayEvents = activeTab === 'upcoming' ? filterEvents(upcomingEvents) : filterEvents(pastEvents);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={COLORS.primaryLight} />}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold' }}>
          Events
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('GoogleCalendar')} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Icon name="calendar" size={14} color={COLORS.primary} style={{ marginRight: 4 }} />
          <Text style={{ color: COLORS.primary, fontSize: 14 }}>Calendar</Text>
        </TouchableOpacity>
      </View>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search events..." />

      {/* Type filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
        {['all', 'district_house', 'marquee', 'online'].map((type) => (
          <TouchableOpacity
            key={type}
            onPress={() => setFilterType(type)}
            style={{
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              borderRadius: RADIUS.full,
              backgroundColor: filterType === type ? COLORS.primary : COLORS.inputBg,
              borderWidth: 1,
              borderColor: filterType === type ? COLORS.primary : COLORS.inputBorder,
              marginRight: SPACING.sm,
            }}
          >
            <Text style={{ color: filterType === type ? COLORS.white : COLORS.textSecondary, fontSize: 13, textTransform: 'capitalize' }}>
              {type === 'all' ? 'All' : type.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TabBar
        tabs={[
          { key: 'upcoming', label: 'Upcoming', count: upcomingEvents.length },
          { key: 'past', label: 'Past', count: pastEvents.length },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {displayEvents.length === 0 ? (
        <EmptyState title="No events found" subtitle="Try adjusting your filters" />
      ) : (
        displayEvents.map((event: any) => (
          <TouchableOpacity key={event.id} style={{ marginBottom: SPACING.md }} onPress={() => navigation.navigate('EventDetail', { event })} activeOpacity={0.7}>
            <Card variant={event.is_tonight_list ? 'highlighted' : 'default'}>
              {event.image_url && (
                <Image
                  source={{ uri: event.image_url }}
                  style={{ width: '100%', height: 160, borderRadius: RADIUS.md, marginBottom: SPACING.md }}
                  resizeMode="cover"
                />
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{event.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs }}>
                    <Icon name="calendar" size={13} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
                      {format(new Date(event.date), "EEEE, MMM d, yyyy 'at' h:mm a")}
                    </Text>
                  </View>
                  {event.location && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Icon name="location" size={13} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
                        {event.location}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, flexWrap: 'wrap' }}>
                <Badge color={event.event_type === 'marquee' ? COLORS.purple : event.event_type === 'online' ? COLORS.blue : COLORS.primary}>
                  {event.event_type?.replace('_', ' ') || 'Event'}
                </Badge>
                {event.category && (
                  <Badge variant="outline" color={COLORS.primaryLight}>
                    {event.category}
                  </Badge>
                )}
                {event.is_tonight_list && <Badge color={COLORS.warning}>Tonight's List</Badge>}
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}
