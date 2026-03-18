import React from 'react';
import { View, Text, ScrollView, Linking, Image, ImageBackground } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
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
          {upcoming.map((event: any) => {
            const eventDate = new Date(event.date);
            return (
            <Card key={event.id} variant="purple" style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
              <View style={{ flexDirection: 'row', marginBottom: SPACING.md }}>
                <View style={{ width: 76, height: 76, borderRadius: RADIUS.md, overflow: 'hidden', marginRight: SPACING.md, backgroundColor: COLORS.purple + '30' }}>
                  {event.image_url ? (
                    <ImageBackground source={{ uri: event.image_url }} style={{ width: 76, height: 76, justifyContent: 'flex-end' }} resizeMode="cover">
                      <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 2, alignItems: 'center' }}>
                        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 10, fontWeight: '700' }}>{format(eventDate, 'MMM d')}</Text>
                      </View>
                    </ImageBackground>
                  ) : (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: COLORS.purple, fontSize: 18, fontWeight: '800' }}>{format(eventDate, 'd')}</Text>
                      <Text style={{ color: COLORS.textMuted, fontSize: 10, fontWeight: '600', textTransform: 'uppercase' }}>{format(eventDate, 'MMM')}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Badge color={COLORS.purple} style={{ alignSelf: 'flex-start', marginBottom: SPACING.xs }}>MARQUEE</Badge>
                  <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }} numberOfLines={2}>{event.title}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="calendar" size={13} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
                  {format(eventDate, "EEEE, MMM d, yyyy 'at' h:mm a")}
                </Text>
              </View>
              {event.location && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Icon name="location" size={13} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                  <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>{event.location}</Text>
                </View>
              )}
              {event.description && (
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, lineHeight: 20 }} numberOfLines={3}>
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
            );
          })}
        </>
      )}

      {past.length > 0 && (
        <>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
            Past Marquee Events
          </Text>
          {past.map((event: any) => {
            const eventDate = new Date(event.date);
            return (
            <Card key={event.id} style={{ marginBottom: SPACING.md, padding: SPACING.md, opacity: 0.7 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 52, height: 52, borderRadius: RADIUS.sm, overflow: 'hidden', marginRight: SPACING.md, backgroundColor: COLORS.purple + '20' }}>
                  {event.image_url ? (
                    <ImageBackground source={{ uri: event.image_url }} style={{ width: 52, height: 52, justifyContent: 'flex-end' }} resizeMode="cover">
                      <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 1, alignItems: 'center' }}>
                        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 9, fontWeight: '700' }}>{format(eventDate, 'MMM d')}</Text>
                      </View>
                    </ImageBackground>
                  ) : (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: COLORS.purple, fontSize: 16, fontWeight: '800' }}>{format(eventDate, 'd')}</Text>
                      <Text style={{ color: COLORS.textMuted, fontSize: 9, fontWeight: '600', textTransform: 'uppercase' }}>{format(eventDate, 'MMM')}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontWeight: '600' }} numberOfLines={1}>{event.title}</Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 2 }}>{format(eventDate, 'MMM d, yyyy')}</Text>
                </View>
              </View>
            </Card>
            );
          })}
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
