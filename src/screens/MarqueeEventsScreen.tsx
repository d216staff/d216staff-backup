import React from 'react';
import { View, Text, ScrollView, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function MarqueeEventsScreen({ navigation }: any) {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ['marquee-events'],
    queryFn: async () => {
      const all = await base44.entities.Event.list('-date', 100);
      return all.filter((e: any) => e.event_type === 'marquee');
    },
  });

  if (isLoading) return <LoadingScreen message="Loading Marquee Events..." />;

  const upcoming = events.filter((e: any) => new Date(e.date) >= new Date());
  const past = events.filter((e: any) => new Date(e.date) < new Date());

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Marquee Events" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
                Our biggest events and festivals
      </Text>

      {upcoming.length > 0 && (
        <>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
            Upcoming Marquee Events
          </Text>
          {upcoming.map((event: any) => (
            <Card key={event.id} variant="purple" style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
              <Badge color={COLORS.purple} style={{ alignSelf: 'flex-start', marginBottom: SPACING.sm }}>MARQUEE</Badge>
              <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold' }}>{event.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm }}>
                <Icon name="calendar" size={14} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>
                  {format(new Date(event.date), "EEEE, MMM d, yyyy 'at' h:mm a")}
                </Text>
              </View>
              {event.location && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Icon name="location" size={14} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                  <Text style={{ color: COLORS.textMuted, fontSize: 14 }}>{event.location}</Text>
                </View>
              )}
              {event.description && (
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, lineHeight: 20 }}>
                  {event.description}
                </Text>
              )}
              {event.humanitix_event_id && (
                <Button
                  title="Get Tickets"
                  onPress={() => Linking.openURL(`https://events.humanitix.com/event/${event.humanitix_event_id}`)}
                  style={{ marginTop: SPACING.md }}
                />
              )}
            </Card>
          ))}
        </>
      )}

      {past.length > 0 && (
        <>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
            Past Marquee Events
          </Text>
          {past.map((event: any) => (
            <Card key={event.id} style={{ marginBottom: SPACING.md, padding: SPACING.md, opacity: 0.7 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600' }}>{event.title}</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 2 }}>
                {format(new Date(event.date), 'MMM d, yyyy')}
              </Text>
            </Card>
          ))}
        </>
      )}

      {events.length === 0 && (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="sparkles" size={48} color={COLORS.textSecondary} />
          <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No marquee events yet</Text>
        </Card>
      )}
    </ScrollView>
  );
}
