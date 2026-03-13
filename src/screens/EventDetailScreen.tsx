import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, Linking, RefreshControl, Alert, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const FALLBACK_HERO = require('../../assets/hero-event-2.jpg');
const { width: SCREEN_W } = Dimensions.get('window');

export default function EventDetailScreen({ navigation, route }: any) {
  const event = route?.params?.event;
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  // Optionally fetch the latest version
  const { data: latestEvent, isRefetching, refetch } = useQuery({
    queryKey: ['event-detail', event?.id],
    queryFn: () => base44.entities.Event.get(event.id),
    enabled: !!event?.id,
    initialData: event,
  });

  // Check if user already RSVP'd
  const { data: existingRsvp } = useQuery({
    queryKey: ['my-rsvp', event?.id],
    queryFn: async () => {
      if (!user) return null;
      const rsvps = await base44.entities.RSVP.filter({ event_id: event.id, user_email: user.email });
      return rsvps[0] || null;
    },
    enabled: !!event?.id && !!user,
  });

  // RSVP mutation
  const rsvpMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sign in required');
      return base44.entities.RSVP.create({
        event_id: e.id,
        user_email: user.email,
        user_name: user.full_name || user.email,
        status: 'going',
        source: 'app',
        rsvp_date: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-rsvp', event?.id] });
      Alert.alert('RSVP Confirmed!', "You're on the list. See you there!");
    },
    onError: (err: any) => Alert.alert('Error', err.message),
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
  const hasExternalTickets = !!e.ticket_url;
  const hasPrice = e.ticket_price != null && e.ticket_price > 0;

  // Buy ticket in-app (when no external URL)
  const handleBuyTicket = () => {
    if (!user) { navigation.navigate('Login'); return; }
    navigation.navigate('Checkout', {
      type: 'shop',
      items: [{
        id: `ticket-${e.id}`,
        name: `${e.title} — Ticket`,
        price: e.ticket_price,
        quantity: 1,
      }],
      amount: e.ticket_price,
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      {/* Hero image with gradient overlay */}
      <ImageBackground
        source={e.image_url ? { uri: e.image_url } : FALLBACK_HERO}
        style={{ height: 260 }}
        imageStyle={{ resizeMode: 'cover' }}
      >
        <LinearGradient
          colors={['rgba(13,6,40,0.3)', 'rgba(13,6,40,0.7)', 'rgba(32,18,77,1)']}
          style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.lg }}
        >
          <View style={{ flexDirection: 'row', gap: SPACING.xs, marginBottom: SPACING.sm, flexWrap: 'wrap' }}>
            <Badge color={typeColor}>{e.event_type?.replace('_', ' ') || 'Event'}</Badge>
            {e.category && <Badge color={COLORS.primaryLight}>{e.category}</Badge>}
            {e.is_members_only && <Badge color={COLORS.purple}>Members Only</Badge>}
            {e.is_featured && <Badge color={COLORS.orange}>Featured</Badge>}
            {isPast && <Badge color={COLORS.gray}>Past</Badge>}
          </View>
          <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: 'bold' }}>{e.title}</Text>
        </LinearGradient>
      </ImageBackground>

      <View style={{ padding: SPACING.lg }}>
        <HeaderBack title="" onBack={() => navigation.goBack()} />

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
              <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600' }}>
                {format(new Date(e.date), "EEEE, MMMM d, yyyy")}
              </Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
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
                <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600' }}>{e.location}</Text>
              </View>
            </View>
          )}
        </Card>

        {/* Ticket info */}
        {(e.ticket_price != null || e.capacity) && (
          <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.md }}>
            {e.ticket_price != null && (
              <Card style={{ flex: 1 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>Ticket Price</Text>
                <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
                  {e.ticket_price === 0 ? 'Free' : `$${e.ticket_price}`}
                </Text>
              </Card>
            )}
            {e.capacity && (
              <Card style={{ flex: 1 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>Capacity</Text>
                <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>{e.capacity}</Text>
              </Card>
            )}
          </View>
        )}

        {/* Description */}
        {e.description && (
          <Card style={{ marginBottom: SPACING.md }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600', marginBottom: SPACING.sm }}>About</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 }}>
              {e.description}
            </Text>
          </Card>
        )}

        {/* Action buttons */}
        {!isPast && (
          <View style={{ gap: SPACING.sm, marginBottom: SPACING.md }}>
            {hasExternalTickets ? (
              // External ticket link (Eventbrite, Humanitix, etc.)
              <Button
                title="Get Tickets"
                onPress={() => Linking.openURL(e.ticket_url)}
                fullWidth
                size="lg"
              />
            ) : hasPrice ? (
              // In-app purchase
              <Button
                title={`Buy Ticket · $${e.ticket_price}`}
                onPress={handleBuyTicket}
                fullWidth
                size="lg"
              />
            ) : null}

            {/* RSVP button (free events or in addition to tickets) */}
            {!existingRsvp ? (
              <Button
                title={e.ticket_price === 0 || !hasPrice ? "RSVP — I'm Going" : "RSVP (I already have a ticket)"}
                variant={hasExternalTickets || hasPrice ? 'outline' : 'primary'}
                onPress={() => {
                  if (!user) { navigation.navigate('Login'); return; }
                  rsvpMutation.mutate();
                }}
                loading={rsvpMutation.isPending}
                fullWidth
              />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.sm }}>
                <Icon name="check-circle" size={16} color={COLORS.success} style={{ marginRight: 6 }} />
                <Text style={{ color: COLORS.success, fontSize: 13, fontWeight: '600' }}>You're on the list!</Text>
              </View>
            )}
          </View>
        )}

        {/* Integration info */}
        {(e.eventbrite_event_id || e.humanitix_event_id) && (
          <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm }}>
            {e.eventbrite_event_id && <Badge color={COLORS.orange}>Eventbrite</Badge>}
            {e.humanitix_event_id && <Badge color={COLORS.cyan}>Humanitix</Badge>}
          </View>
        )}
      </View>

      {/* Admin FAB */}
      {isAdmin && (
        <View style={{ position: 'absolute', bottom: 24, right: 20, gap: 12, alignItems: 'flex-end' }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('StaffEvents', { editEventId: e.id })}
            style={{
              flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary,
              paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24,
              shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
            }}
          >
            <Icon name="edit" size={16} color={COLORS.white} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 13 }}>Edit Event</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              Alert.alert('Delete Event', `Delete "${e.title}"?`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: async () => {
                  try {
                    await base44.entities.Event.delete(e.id);
                    queryClient.invalidateQueries({ queryKey: ['events'] });
                    Alert.alert('Deleted');
                    navigation.goBack();
                  } catch (err: any) { Alert.alert('Error', err.message); }
                }},
              ]);
            }}
            style={{
              flexDirection: 'row', alignItems: 'center', backgroundColor: '#ef4444',
              paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24,
              shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
            }}
          >
            <Icon name="trash-2" size={16} color={COLORS.white} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 13 }}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}
