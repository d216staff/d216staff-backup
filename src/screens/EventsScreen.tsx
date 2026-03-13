import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, RefreshControl, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { SearchBar, TabBar, EmptyState } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const HERO_IMG = require('../../assets/hero-event-3.jpg');
const FALLBACK_EVENT = require('../../assets/hero-event-1.jpg');
const { width: SCREEN_W } = Dimensions.get('window');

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

  const typeColor = (type: string) =>
    type === 'marquee' ? COLORS.purple : type === 'online' ? COLORS.blue : COLORS.primary;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={COLORS.primaryLight} />}
    >
      {/* Hero banner */}
      <ImageBackground source={HERO_IMG} style={{ height: 160 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.4)', 'rgba(50,16,252,0.35)', 'rgba(13,6,40,0.95)']}
          style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg }}
        >
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold' }}>Events</Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>
            Evenings at The District House & beyond
          </Text>
        </LinearGradient>
      </ImageBackground>

      <View style={{ padding: SPACING.lg, paddingTop: SPACING.md }}>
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

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm }}>
          <TabBar
            tabs={[
              { key: 'upcoming', label: 'Upcoming', count: upcomingEvents.length },
              { key: 'past', label: 'Past', count: pastEvents.length },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
          <TouchableOpacity onPress={() => navigation.navigate('GoogleCalendar')} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="calendar" size={14} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={{ color: COLORS.primary, fontSize: 13 }}>Calendar</Text>
          </TouchableOpacity>
        </View>

        {displayEvents.length === 0 ? (
          <EmptyState title="No events found" subtitle="Try adjusting your filters" />
        ) : (
          displayEvents.map((event: any) => (
            <TouchableOpacity
              key={event.id}
              style={{ marginBottom: SPACING.lg }}
              onPress={() => navigation.navigate('EventDetail', { event })}
              activeOpacity={0.8}
            >
              {/* Eventbrite-style image card */}
              <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.md, borderWidth: 1, borderColor: 'rgba(50,16,252,0.2)' }}>
                <ImageBackground
                  source={event.image_url ? { uri: event.image_url } : FALLBACK_EVENT}
                  style={{ height: 170 }}
                  imageStyle={{ resizeMode: 'cover' }}
                >
                  <LinearGradient
                    colors={['transparent', 'rgba(13,6,40,0.85)']}
                    style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
                  >
                    <View style={{ flexDirection: 'row', gap: SPACING.xs }}>
                      <Badge color={typeColor(event.event_type)}>
                        {event.event_type?.replace('_', ' ') || 'Event'}
                      </Badge>
                      {event.is_tonight_list && <Badge color={COLORS.warning}>Tonight</Badge>}
                    </View>
                  </LinearGradient>
                </ImageBackground>

                {/* Info area */}
                <View style={{ backgroundColor: COLORS.cardBg, padding: SPACING.md }}>
                  <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: '700', marginBottom: 4 }} numberOfLines={2}>
                    {event.title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}>
                    <Icon name="calendar" size={13} color={COLORS.secondary} style={{ marginRight: 5 }} />
                    <Text style={{ color: COLORS.secondary, fontSize: 13, fontWeight: '500' }}>
                      {format(new Date(event.date), "EEE, MMM d 'at' h:mm a")}
                    </Text>
                  </View>
                  {event.location && (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Icon name="location" size={13} color={COLORS.textMuted} style={{ marginRight: 5 }} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 12 }} numberOfLines={1}>{event.location}</Text>
                    </View>
                  )}
                  {event.ticket_price != null && (
                    <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600', marginTop: 6 }}>
                      {event.ticket_price === 0 ? 'Free' : `From $${event.ticket_price}`}
                    </Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}
