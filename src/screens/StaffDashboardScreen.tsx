import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, ImageBackground } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, addDays } from 'date-fns';

const STAFF_SECTIONS = [
  { title: "Tonight's List", screen: 'StaffTonightList', icon: 'clipboard', color: COLORS.purple },
  { title: 'Event Management', screen: 'StaffEvents', icon: 'calendar', color: COLORS.blue },
  { title: 'Member Management', screen: 'StaffMembers', icon: 'people', color: COLORS.blue },
  { title: 'Venue Management', screen: 'StaffVenues', icon: 'location', color: COLORS.green },
  { title: 'Volunteer Mgmt', screen: 'StaffVolunteerManagement', icon: 'hand-raised', color: COLORS.purple },
  { title: 'Check-In Station', screen: 'StaffCheckIn', icon: 'check-circle', color: COLORS.green },
  { title: 'Door Sales', screen: 'StaffDoorSales', icon: 'ticket', color: COLORS.orange },
  { title: 'Volunteers & Comps', screen: 'StaffVolunteers', icon: 'handshake', color: COLORS.purple },
  { title: 'Event Checklist', screen: 'StaffChecklist', icon: 'check-square', color: COLORS.pink },
  { title: 'Vendor Check-In', screen: 'StaffVendors', icon: 'cube', color: COLORS.cyan },
  { title: 'Sync Settings', screen: 'StaffSync', icon: 'sync', color: COLORS.gray },
];

export default function StaffDashboardScreen({ navigation }: any) {
  const { user } = useAuth();

  const { data: allEvents = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['all-staff-events'],
    queryFn: () => base44.entities.Event.list('-date', 100),
    enabled: !!user,
  });

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-list'],
    queryFn: async () => {
      const marked = await base44.entities.Event.filter({ is_tonight_list: true });
      if (marked.length > 0 && new Date(marked[0].date) >= startOfDay(new Date())) {
        return marked[0];
      }
      const all = await base44.entities.Event.list('date', 100);
      const upcoming = all.filter((e: any) => new Date(e.date) >= startOfDay(new Date()));
      return upcoming.length > 0 ? upcoming.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())[0] : null;
    },
    enabled: !!user,
  });

  if (isLoading) return <LoadingScreen message="Loading Staff Dashboard..." />;

  const now = new Date();
  const today = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);

  const todayEvents = allEvents.filter((e: any) => {
    const d = new Date(e.date);
    return d >= today && d <= todayEnd;
  });

  const thisWeekEvents = allEvents.filter((e: any) => {
    const d = new Date(e.date);
    return d >= weekStart && d <= weekEnd;
  });

  const upcomingEvents = allEvents.filter((e: any) => new Date(e.date) >= now)
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold', marginBottom: SPACING.sm }}>
        D216 Staff Dashboard
      </Text>
      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
        Event management and operations control center
      </Text>

      {/* Stats Row */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.xl }}>
        <StatsCard title="Today" value={todayEvents.length} subtitle="events" color={COLORS.primary} onPress={() => navigation.navigate('StaffEvents')} />
        <StatsCard title="This Week" value={thisWeekEvents.length} subtitle="events" color={COLORS.purple} onPress={() => navigation.navigate('StaffEvents')} />
        <StatsCard title="Upcoming" value={upcomingEvents.length} subtitle="total" color={COLORS.blue} onPress={() => navigation.navigate('StaffEvents')} />
      </View>

      {/* Tonight's Event */}
      {tonightEvent && (
        <TouchableOpacity
          onPress={() => navigation.navigate('StaffTonightList')}
          style={{ marginBottom: SPACING.xl }}
        >
          <Card variant="yellow">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.warning, fontSize: 13, fontWeight: '600', marginBottom: SPACING.xs }}>
                  <Icon name="star" size={13} color={COLORS.warning} /> TODAY'S EVENT
                </Text>
                <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
                  {tonightEvent.title}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm }}>
                  <Icon name="calendar" size={13} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                  <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
                    {format(new Date(tonightEvent.date), "EEEE, MMM d 'at' h:mm a")}
                  </Text>
                </View>
                {tonightEvent.location && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Icon name="location" size={13} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
                      {tonightEvent.location}
                    </Text>
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md }}>
                  <Badge color={COLORS.warning} textColor="#000">
                    {tonightEvent.event_type?.replace('_', ' ') || 'Event'}
                  </Badge>
                </View>
              </View>
              <Icon name="forward" size={22} color={COLORS.warning} />
            </View>
          </Card>
        </TouchableOpacity>
      )}

      {/* Staff Sections Grid */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
        Operations
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md }}>
        {STAFF_SECTIONS.map((section) => (
          <TouchableOpacity
            key={section.screen}
            onPress={() => navigation.navigate(section.screen)}
            style={{
              width: '47%',
              backgroundColor: COLORS.cardBg,
              borderWidth: 1,
              borderColor: section.color + '50',
              borderRadius: RADIUS.lg,
              padding: SPACING.lg,
            }}
          >
            <Icon name={section.icon} size={28} color={section.color} style={{ marginBottom: SPACING.sm }} />
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600' }}>{section.title}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Upcoming Events List */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
        Upcoming Events
      </Text>
      {upcomingEvents.slice(0, 5).map((event: any) => {
        const eventDate = new Date(event.date);
        return (
        <TouchableOpacity key={event.id} onPress={() => navigation.navigate('EventDetail', { event })} activeOpacity={0.8}>
          <Card style={{ marginBottom: SPACING.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {/* Thumbnail with date overlay */}
              <View style={{ width: 56, height: 56, borderRadius: RADIUS.sm, overflow: 'hidden', marginRight: SPACING.md, backgroundColor: COLORS.primary + '20' }}>
                {event.image_url ? (
                  <ImageBackground source={{ uri: event.image_url }} style={{ width: 56, height: 56, justifyContent: 'flex-end' }} resizeMode="cover">
                    <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 1, alignItems: 'center' }}>
                      <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 9, fontWeight: '700' }}>{format(eventDate, 'MMM d')}</Text>
                    </View>
                  </ImageBackground>
                ) : (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: COLORS.primary, fontSize: 15, fontWeight: '800' }}>{format(eventDate, 'd')}</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 9, fontWeight: '600', textTransform: 'uppercase' }}>{format(eventDate, 'MMM')}</Text>
                  </View>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{event.title}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                  {format(eventDate, "EEE, MMM d 'at' h:mm a")}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: SPACING.xs, alignItems: 'center' }}>
                <Badge color={event.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>
                  {event.event_type?.replace('_', ' ')}
                </Badge>
                {event.is_tonight_list && <Badge color={COLORS.warning}>Active</Badge>}
                <Icon name="forward" size={14} color={COLORS.textMuted} />
              </View>
            </View>
          </Card>
        </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
