import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Linking, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function EventDetailScreen({ navigation, route }: any) {
  const event = route?.params?.event;
  const { user } = useAuth();

  // Optionally fetch the latest version
  const { data: latestEvent, isRefetching, refetch } = useQuery({
    queryKey: ['event-detail', event?.id],
    queryFn: () => base44.entities.Event.get(event.id),
    enabled: !!event?.id,
    initialData: event,
  });

  const e = latestEvent || event;

  if (!e) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: COLORS.textSecondary }}>Event not found</Text>
      </View>
    );
  }

  const isPast = new Date(e.date) < new Date();
  const typeColor = e.event_type === 'marquee' ? COLORS.purple : e.event_type === 'online' ? COLORS.blue : COLORS.primary;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      {/* Hero image */}
      {e.image_url && (
        <Image
          source={{ uri: e.image_url }}
          style={{ width: '100%', height: 220 }}
          resizeMode="cover"
        />
      )}

      <View style={{ padding: SPACING.lg }}>
        <HeaderBack title="" onBack={() => navigation.goBack()} />

        {/* Badges row */}
        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md, flexWrap: 'wrap' }}>
          <Badge color={typeColor}>{e.event_type?.replace('_', ' ') || 'Event'}</Badge>
          {e.category && <Badge color={COLORS.primaryLight}>{e.category}</Badge>}
          {e.is_members_only && <Badge color={COLORS.purple}>Members Only</Badge>}
          {e.is_featured && <Badge color={COLORS.orange}>Featured</Badge>}
          {isPast && <Badge color={COLORS.gray}>Past</Badge>}
        </View>

        {/* Title */}
        <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: 'bold', marginBottom: SPACING.md }}>
          {e.title}
        </Text>

        {/* Date & time */}
        <Card style={{ marginBottom: SPACING.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: e.location ? SPACING.md : 0 }}>
            <View style={{
              width: 40, height: 40, borderRadius: RADIUS.md,
              backgroundColor: COLORS.primary + '20', alignItems: 'center', justifyContent: 'center',
              marginRight: SPACING.md,
            }}>
              <Icon name="calendar" size={20} color={COLORS.primary} />
            </View>
            <View>
              <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600' }}>
                {format(new Date(e.date), "EEEE, MMMM d, yyyy")}
              </Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
                {format(new Date(e.date), "h:mm a")}
                {e.end_date ? ` – ${format(new Date(e.end_date), "h:mm a")}` : ''}
              </Text>
            </View>
          </View>
          {e.location && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 40, height: 40, borderRadius: RADIUS.md,
                backgroundColor: COLORS.success + '20', alignItems: 'center', justifyContent: 'center',
                marginRight: SPACING.md,
              }}>
                <Icon name="location" size={20} color={COLORS.success} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600' }}>{e.location}</Text>
              </View>
            </View>
          )}
        </Card>

        {/* Ticket info */}
        {(e.ticket_price || e.capacity) && (
          <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.md }}>
            {e.ticket_price != null && (
              <Card style={{ flex: 1 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Ticket Price</Text>
                <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold' }}>
                  {e.ticket_price === 0 ? 'Free' : `$${e.ticket_price}`}
                </Text>
              </Card>
            )}
            {e.capacity && (
              <Card style={{ flex: 1 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Capacity</Text>
                <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold' }}>{e.capacity}</Text>
              </Card>
            )}
          </View>
        )}

        {/* Description */}
        {e.description && (
          <Card style={{ marginBottom: SPACING.md }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.sm }}>About</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 14, lineHeight: 22 }}>
              {e.description}
            </Text>
          </Card>
        )}

        {/* Action buttons */}
        {!isPast && e.ticket_url && (
          <Button
            title="Get Tickets"
            onPress={() => Linking.openURL(e.ticket_url)}
            fullWidth
            size="lg"
            style={{ marginBottom: SPACING.md }}
          />
        )}

        {/* Integration info */}
        {(e.eventbrite_event_id || e.humanitix_event_id) && (
          <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm }}>
            {e.eventbrite_event_id && <Badge color={COLORS.orange}>Eventbrite</Badge>}
            {e.humanitix_event_id && <Badge color={COLORS.cyan}>Humanitix</Badge>}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
