import React from 'react';
import { View, Text, ScrollView, ImageBackground, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const HERO_IMG = require('../../assets/hero-event-1.jpg');
const FALLBACK_EVENT = require('../../assets/hero-event-3.jpg');
const MARQUEE_FALLBACK = require('../../assets/tier-marquee.jpg');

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

  const renderEventCard = (event: any, isPast = false) => {
    const imgSource = event.image_url ? { uri: event.image_url } : FALLBACK_EVENT;
    return (
      <TouchableOpacity
        key={event.id}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
        style={{
          marginBottom: SPACING.lg,
          borderRadius: RADIUS.xl,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: 'rgba(168,85,247,0.25)',
          opacity: isPast ? 0.65 : 1,
          ...SHADOWS.md,
        }}
      >
        <ImageBackground source={imgSource} style={{ height: isPast ? 140 : 200 }} imageStyle={{ resizeMode: 'cover' }}>
          <LinearGradient
            colors={['transparent', 'rgba(13,6,40,0.85)']}
            style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
          >
            <Badge color="#a855f7" style={{ alignSelf: 'flex-start', marginBottom: 6 }}>MARQUEE</Badge>
            <Text style={{ color: COLORS.white, fontSize: isPast ? 16 : 20, fontWeight: '800' }} numberOfLines={2}>
              {event.title}
            </Text>
          </LinearGradient>
        </ImageBackground>

        <View style={{ backgroundColor: COLORS.cardBg, padding: SPACING.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Icon name="calendar" size={14} color="#a855f7" style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
              {format(new Date(event.date), isPast ? 'MMM d, yyyy' : "EEEE, MMM d, yyyy 'at' h:mm a")}
            </Text>
          </View>
          {event.location && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Icon name="location" size={14} color={COLORS.textMuted} style={{ marginRight: 6 }} />
              <Text style={{ color: COLORS.textMuted, fontSize: 13 }} numberOfLines={1}>{event.location}</Text>
            </View>
          )}
          {!isPast && event.description && (
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 4, lineHeight: 18 }} numberOfLines={2}>
              {event.description}
            </Text>
          )}
          {!isPast && (event.price || event.humanitix_event_id) && (
            <View style={{
              flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
              marginTop: SPACING.sm, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)',
            }}>
              {event.price ? (
                <Text style={{ color: '#a855f7', fontWeight: '700', fontSize: 16 }}>${event.price}</Text>
              ) : (
                <Text style={{ color: '#22c55e', fontWeight: '600', fontSize: 13 }}>Free</Text>
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: '#a855f7', fontWeight: '600', fontSize: 13, marginRight: 4 }}>Get Tickets</Text>
                <Icon name="arrow-forward" size={14} color="#a855f7" />
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Hero */}
      <ImageBackground source={HERO_IMG} style={{ height: 200 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.2)', 'rgba(168,85,247,0.35)', 'rgba(32,18,77,1)']}
          style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg }}
        >
          <Text style={{ color: '#a855f7', fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 4 }}>DISTRICT 216</Text>
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: '800' }}>Marquee Events</Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>Our biggest events and festivals</Text>
        </LinearGradient>
      </ImageBackground>

      <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.md }}>
        <HeaderBack title="" onBack={() => navigation.goBack()} />

        {upcoming.length > 0 && (
          <>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700', marginBottom: SPACING.md }}>
              Upcoming
            </Text>
            {upcoming.map((e: any) => renderEventCard(e))}
          </>
        )}

        {past.length > 0 && (
          <>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700', marginTop: SPACING.md, marginBottom: SPACING.md }}>
              Past Events
            </Text>
            {past.map((e: any) => renderEventCard(e, true))}
          </>
        )}

        {events.length === 0 && (
          <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', marginTop: SPACING.lg }}>
            <ImageBackground source={MARQUEE_FALLBACK} style={{ height: 180 }} imageStyle={{ resizeMode: 'cover' }}>
              <LinearGradient
                colors={['transparent', 'rgba(13,6,40,0.9)']}
                style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', padding: SPACING.lg }}
              >
                <Icon name="sparkles" size={36} color="#a855f7" />
                <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700', marginTop: SPACING.sm }}>
                  No marquee events yet
                </Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Check back soon for our biggest events</Text>
              </LinearGradient>
            </ImageBackground>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
