import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  Dimensions,
  ImageBackground,
  StatusBar,
  Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS, GLASS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { LoadingScreen } from '../components/ui/Common';
import { MercuryBlobs } from '../components/ui/MercuryBlobs';
import { format } from 'date-fns';

const { width: SCREEN_W } = Dimensions.get('window');

/* ── bundled assets ───────────────────────────────── */
const LOGO_ICON = require('../../assets/logo-icon.png');
const HERO_EVENT_FALLBACK = require('../../assets/hero-event-1.jpg');
const TIER_IMAGES: Record<string, any> = {
  Online: require('../../assets/tier-online.jpg'),
  TDH: require('../../assets/tier-tdh.jpg'),
  Marquee: require('../../assets/tier-marquee.jpg'),
  Business: require('../../assets/tier-business.jpg'),
};

const GALLERY_IMAGES = [
  require('../../assets/gallery-stage.jpg'),
  require('../../assets/gallery-panel.jpg'),
  require('../../assets/gallery-crowd.jpg'),
  require('../../assets/gallery-venue.jpg'),
  require('../../assets/gallery-speaker.jpg'),
  require('../../assets/gallery-women-panel.jpg'),
  require('../../assets/gallery-outdoor.jpg'),
  require('../../assets/gallery-launch.jpg'),
];

/* ── action shortcuts ──────────────────────────────── */
const QUICK_ACTIONS = [
  { title: 'Events',      screen: 'Events',         icon: 'calendar',        color: '#3b82f6' },
  { title: 'Community',   screen: 'Community',       icon: 'chat',            color: '#a855f7' },
  { title: 'Videos',      screen: 'Videos',          icon: 'video',           color: '#ef4444' },
  { title: 'Camera',      screen: 'EventScanner',    icon: 'camera',          color: '#64748b' },
  { title: 'Memberships', screen: 'Memberships',     icon: 'star',            color: '#f59e0b' },
  { title: 'Shop',        screen: 'Shop',            icon: 'bag',             color: '#22c55e' },
  { title: 'Calendar',    screen: 'GoogleCalendar',  icon: 'calendar-filled', color: '#06b6d4' },
];
const ADMIN_ACTION = { title: 'Staff', screen: 'StaffDashboard', icon: 'settings', color: '#ec4899' };

/* ── small helpers ─────────────────────────────────── */
function SectionHeader({ title, onPress, actionLabel = 'View All', style }: any) {
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md }, style]}>
      <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' }}>{title}</Text>
      {onPress && (
        <TouchableOpacity onPress={onPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ color: COLORS.secondary, fontSize: 12, fontWeight: '600' }}>
            {actionLabel} →
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const SECTION_GAP = 40;

function Divider() {
  return <View style={{ height: SECTION_GAP }} />;
}

/* ══════════════════════════════════════════════════════
   HomeScreen — merged with district216.com
   ══════════════════════════════════════════════════════ */
export default function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  /* ── data ─────────────────────────────────────────── */
  const { data: events = [], isLoading: eventsLoading, isRefetching } = useQuery({
    queryKey: ['upcoming-events'],
    queryFn: async () => {
      const all = await base44.entities.Event.list('date', 50);
      return all.filter((e: any) => new Date(e.date) >= new Date());
    },
  });

  const { data: articles = [], isLoading: articlesLoading } = useQuery({
    queryKey: ['latest-articles'],
    queryFn: () => base44.entities.Article.list('-created_date', 8),
  });

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['upcoming-events'] });
    queryClient.invalidateQueries({ queryKey: ['latest-articles'] });
  }, [queryClient]);

  if (eventsLoading && articlesLoading) return <LoadingScreen message="Loading..." />;

  const tdhEvents = events.filter((e: any) => e.event_type !== 'marquee').slice(0, 4);
  const marqueeEvent = events.find((e: any) => e.event_type === 'marquee');
  const actions = [...QUICK_ACTIONS, ...(user?.role === 'admin' ? [ADMIN_ACTION] : [])];

  /* ── render ──────────────────────────────────────── */
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: GLASS.tabBarHeight + 80 }}
        showsVerticalScrollIndicator={false}
        bounces={false}
        alwaysBounceVertical={false}
        overScrollMode="never"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} tintColor={COLORS.primary} />}
      >

        {/* ════════════════════════════════════════════
            1. HERO — mercury blob background with gradient
           ════════════════════════════════════════════ */}
        <MercuryBlobs minHeight={420}>
          <View
            style={{
              flex: 1,
              paddingTop: insets.top + GLASS.headerHeight + GLASS.floatMargin + 12,
              paddingBottom: SPACING.xl,
              paddingHorizontal: SPACING.lg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image source={LOGO_ICON} style={{ width: 90, height: 90, marginBottom: 12 }} resizeMode="contain" />

            <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase', textAlign: 'center' }}>
              Your Psychedelic{'\n'}Social Club
            </Text>

            <View style={{ width: 40, height: 2, backgroundColor: COLORS.primary, marginVertical: 12, borderRadius: 1 }} />

            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 15, fontWeight: '600', fontStyle: 'italic', textAlign: 'center', letterSpacing: 0.5 }}>
              For Thinkers, Creators & Trailblazers.
            </Text>

            <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 12, maxWidth: SCREEN_W * 0.85 }}>
              Join our mindful community dedicated to connection, healing, learning, and expanding consciousness through art, music, wellness, and psychedelics.
            </Text>

            <TouchableOpacity
              style={{
                marginTop: 18,
                backgroundColor: COLORS.primary,
                paddingHorizontal: 28,
                paddingVertical: 12,
                borderRadius: RADIUS.full,
              }}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('Memberships')}
            >
              <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Become A Member
              </Text>
            </TouchableOpacity>

            {user && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 }}>
                {user.role === 'admin' && (
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.success, marginRight: 6 }} />
                )}
                <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600' }}>
                  Welcome, {user.full_name || user.email?.split('@')[0]}
                  {user.role === 'admin' ? ' · Staff' : ''}
                </Text>
              </View>
            )}
          </View>
        </MercuryBlobs>

        {/* ── QUICK ACTIONS GRID ───────────────────── */}
        <View style={{ marginTop: -24, paddingHorizontal: SPACING.lg, marginBottom: SECTION_GAP }}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
            }}
          >
            {actions.map((item) => {
              const colW = (SCREEN_W - SPACING.lg * 2) / 4;
              return (
                <TouchableOpacity
                  key={item.title}
                  onPress={() => navigation.navigate(item.screen)}
                  activeOpacity={0.7}
                  style={{ width: colW, alignItems: 'center', paddingVertical: SPACING.md }}
                >
                  <View
                    style={{
                      width: 48, height: 48, borderRadius: 14,
                      backgroundColor: `${item.color}18`,
                      alignItems: 'center', justifyContent: 'center', marginBottom: 6,
                    }}
                  >
                    <Icon name={item.icon} size={22} color={item.color} />
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600', textAlign: 'center' }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ════════════════════════════════════════════
            2. UPCOMING EVENINGS AT THE DISTRICT HOUSE
           ════════════════════════════════════════════ */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: 0 }}>
          <SectionHeader
            title="Upcoming Evenings at The District House"
            onPress={() => navigation.navigate('Events')}
          />

          {tdhEvents.length > 0 ? (
            tdhEvents.map((event: any) => (
              <TouchableOpacity
                key={event.id}
                style={{ marginBottom: SPACING.md }}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
              >
                <View style={{
                  flexDirection: 'row',
                  backgroundColor: COLORS.cardBg,
                  borderWidth: 1,
                  borderColor: COLORS.cardBorder,
                  borderRadius: RADIUS.lg,
                  overflow: 'hidden',
                }}>
                  {/* Date pill */}
                  <View style={{
                    width: 56, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: 'rgba(50,16,252,0.15)',
                    paddingVertical: SPACING.md,
                  }}>
                    <Text style={{ color: COLORS.primary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
                      {format(new Date(event.date), 'MMM')}
                    </Text>
                    <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: '800' }}>
                      {format(new Date(event.date), 'd')}
                    </Text>
                  </View>

                  <View style={{ flex: 1, padding: SPACING.md, justifyContent: 'center' }}>
                    <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600' }} numberOfLines={2}>
                      {event.title}
                    </Text>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 11, marginTop: 3 }}>
                      {format(new Date(event.date), "h:mm a")}
                      {event.location ? ` · ${event.location}` : ''}
                    </Text>
                  </View>

                  {event.image_url && (
                    <Image
                      source={{ uri: event.image_url }}
                      style={{ width: 64, height: '100%' }}
                      resizeMode="cover"
                    />
                  )}
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Card>
              <Text style={{ color: COLORS.textSecondary, textAlign: 'center', fontSize: 12, paddingVertical: SPACING.md }}>
                No upcoming TDH events — check back soon!
              </Text>
            </Card>
          )}
        </View>

        <Divider />

        {/* ════════════════════════════════════════════
            3. UPCOMING MARQUEE EVENT
           ════════════════════════════════════════════ */}
        {marqueeEvent ? (
          <View style={{ paddingHorizontal: SPACING.lg, marginBottom: 0 }}>
            <SectionHeader title="Upcoming Marquee Event" />
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('EventDetail', { eventId: marqueeEvent.id })}
            >
              <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(168,85,247,0.35)' }}>
                {marqueeEvent.image_url ? (
                  <ImageBackground
                    source={{ uri: marqueeEvent.image_url }}
                    style={{ height: 200 }}
                    imageStyle={{ borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl }}
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(13,6,40,0.98)']}
                      style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.lg }}
                    >
                      <Badge color={COLORS.purple}>Marquee Event</Badge>
                    </LinearGradient>
                  </ImageBackground>
                ) : (
                  <ImageBackground
                    source={HERO_EVENT_FALLBACK}
                    style={{ height: 200 }}
                    imageStyle={{ borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl }}
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(13,6,40,0.98)']}
                      style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.lg }}
                    >
                      <Badge color={COLORS.purple}>Marquee Event</Badge>
                    </LinearGradient>
                  </ImageBackground>
                )}

                <View style={{ backgroundColor: 'rgba(13,6,40,0.92)', padding: SPACING.lg }}>
                  <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: '700', marginBottom: 6 }} numberOfLines={2}>
                    {marqueeEvent.title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                    <Icon name="calendar" size={13} color={COLORS.secondary} style={{ marginRight: 5 }} />
                    <Text style={{ color: COLORS.secondary, fontSize: 13, fontWeight: '500' }}>
                      {format(new Date(marqueeEvent.date), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                    </Text>
                  </View>
                  {marqueeEvent.location && (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Icon name="location" size={13} color={COLORS.textMuted} style={{ marginRight: 5 }} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 12 }} numberOfLines={1}>{marqueeEvent.location}</Text>
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md }}>
                    <TouchableOpacity
                      style={{ flex: 1, backgroundColor: COLORS.purple, paddingVertical: 10, borderRadius: RADIUS.md, alignItems: 'center' }}
                      activeOpacity={0.8}
                      onPress={() => navigation.navigate('EventDetail', { eventId: marqueeEvent.id })}
                    >
                      <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '700' }}>Buy Tickets</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{ flex: 1, borderWidth: 1, borderColor: 'rgba(168,85,247,0.4)', paddingVertical: 10, borderRadius: RADIUS.md, alignItems: 'center' }}
                      activeOpacity={0.8}
                      onPress={() => navigation.navigate('Events')}
                    >
                      <Text style={{ color: COLORS.purple, fontSize: 12, fontWeight: '600' }}>Past Marquee Events</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* ════════════════════════════════════════════
            4. MANIFESTO QUOTE
           ════════════════════════════════════════════ */}
        <ImageBackground
          source={require('../../assets/gallery-speaker.jpg')}
          style={{ marginBottom: 0, marginTop: SECTION_GAP }}
          imageStyle={{ resizeMode: 'cover' }}
        >
          <LinearGradient
            colors={['rgba(13,6,40,0.88)', 'rgba(50,16,252,0.3)', 'rgba(13,6,40,0.92)']}
            style={{ padding: SPACING.xl, paddingVertical: SPACING.xxl }}
          >
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 15, fontStyle: 'italic', lineHeight: 24, textAlign: 'center' }}>
              "You are a creator. You are a thinker. You are an artist. You are a maker. You are a psychonaut, an innovator, a music lover, a teacher, a citizen of Earth."
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: SPACING.md }}>
              You're tired of bars and empty conversations. You're in search of places to expand, network,
              play, learn, share, and evolve. Welcome to your community.
            </Text>
            <TouchableOpacity
              style={{ alignSelf: 'center', marginTop: SPACING.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.full }}
              activeOpacity={0.7}
              onPress={() => Linking.openURL('https://www.district216.com/manifesto')}
            >
              <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600', letterSpacing: 0.5 }}>
                Read the D216 Manifesto
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </ImageBackground>

        <Divider />

        {/* ════════════════════════════════════════════
            5. FROM THE JOURNAL
           ════════════════════════════════════════════ */}
        {articles.length > 0 && (
          <View style={{ marginBottom: 0 }}>
            <View style={{ paddingHorizontal: SPACING.lg }}>
              <SectionHeader title="From the Journal" onPress={() => navigation.navigate('Journal')} actionLabel="More" />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: SPACING.lg }}
            >
              {articles.slice(0, 8).map((article: any) => (
                <TouchableOpacity
                  key={article.id}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('Journal')}
                  style={{
                    width: SCREEN_W * 0.6,
                    marginRight: SPACING.md,
                    backgroundColor: COLORS.cardBg,
                    borderWidth: 1,
                    borderColor: COLORS.cardBorder,
                    borderRadius: RADIUS.lg,
                    overflow: 'hidden',
                  }}
                >
                  {article.image_url ? (
                    <Image source={{ uri: article.image_url }} style={{ width: '100%', height: 100, borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg }} resizeMode="cover" />
                  ) : (
                    <LinearGradient
                      colors={['rgba(50,16,252,0.2)', 'rgba(168,85,247,0.15)']}
                      style={{ height: 70, borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, justifyContent: 'flex-end', padding: SPACING.sm }}
                    >
                      <Icon name="book" size={20} color="rgba(255,255,255,0.3)" />
                    </LinearGradient>
                  )}
                  <View style={{ padding: SPACING.md }}>
                    <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600', marginBottom: 6 }} numberOfLines={2}>
                      {article.title}
                    </Text>
                    {article.created_date && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                        {format(new Date(article.created_date), 'MMM d, yyyy')}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <Divider />

        {/* ════════════════════════════════════════════
            6. DECRIMINALIZE NATURE SANTA BARBARA
           ════════════════════════════════════════════ */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: 0 }}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => Linking.openURL('https://decriminalizenaturesantabarbara.org/')}
          >
            <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)' }}>
              <ImageBackground
                source={require('../../assets/gallery-outdoor.jpg')}
                style={{ width: '100%' }}
                imageStyle={{ borderRadius: RADIUS.xl }}
              >
                <LinearGradient
                  colors={['rgba(13,6,40,0.7)', 'rgba(34,197,94,0.25)', 'rgba(13,6,40,0.92)']}
                  style={{
                    padding: SPACING.xl,
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="leaf-outline" size={28} color="#22c55e" style={{ marginBottom: SPACING.sm }} />
                  <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '800', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Decriminalize Nature{'\n'}Santa Barbara
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, textAlign: 'center', marginTop: SPACING.sm }}>
                    Live in Santa Barbara? Make Your Voice Heard!
                  </Text>
                  <View style={{ marginTop: SPACING.md, borderWidth: 1, borderColor: '#22c55e', paddingHorizontal: 18, paddingVertical: 8, borderRadius: RADIUS.full }}>
                    <Text style={{ color: '#22c55e', fontSize: 12, fontWeight: '600' }}>Learn More</Text>
                  </View>
                </LinearGradient>
              </ImageBackground>
            </View>
          </TouchableOpacity>
        </View>

        <Divider />

        {/* ════════════════════════════════════════════
            7. MEMBERSHIP PLANS — tier cards
           ════════════════════════════════════════════ */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: 0 }}>
          <SectionHeader title="Membership Plans" />
          <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginBottom: SPACING.md, marginTop: -SPACING.sm }}>
            Choose the plan that fits your journey
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[
              { name: 'Online', color: COLORS.tierOnline, price: '$10/mo', features: ['Online Community', 'Online Curriculum', 'Concierge Discount', '25% TDH Discount', '50% Marquee Discount'] },
              { name: 'TDH', color: COLORS.tierTDH, price: '$25/mo', features: ['All Online perks', 'TDH Events Included', '6 Guest Passes/yr', '50% Marquee Discount', 'Member Discounts'] },
              { name: 'Marquee', color: COLORS.tierMarquee, price: '$50/mo', features: ['All TDH perks', 'Marquee Events Included', '8 Guest Passes/yr', '4 Marquee Guests/yr', '10% Sponsorship'] },
              { name: 'Business', color: COLORS.tierBusiness, price: '$100/mo', features: ['All Marquee perks', '12 Guest Passes/yr', '3 Event Reps', 'Featured Posts', '30% Sponsorship'] },
            ].map((tier) => (
              <View key={tier.name} style={{
                width: SCREEN_W * 0.55,
                marginRight: SPACING.md,
                backgroundColor: COLORS.cardBg,
                borderWidth: 1,
                borderColor: tier.color + '40',
                borderRadius: RADIUS.xl,
                overflow: 'hidden',
              }}>
                <Image
                  source={TIER_IMAGES[tier.name]}
                  style={{ width: '100%', height: 90 }}
                  resizeMode="cover"
                />
                <View style={{ padding: SPACING.lg }}>
                  <Text style={{ color: tier.color, fontSize: 16, fontWeight: '800' }}>{tier.name}</Text>
                  <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: '700', marginTop: 4 }}>{tier.price}</Text>
                  <View style={{ height: 1, backgroundColor: tier.color + '30', marginVertical: SPACING.md }} />
                  {tier.features.map((f, i) => (
                    <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
                      <Icon name="check" size={12} color={tier.color} style={{ marginRight: 6 }} />
                      <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>{f}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={{
              marginTop: SPACING.lg,
              backgroundColor: COLORS.primary,
              paddingVertical: 14,
              borderRadius: RADIUS.lg,
              alignItems: 'center',
            }}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Memberships')}
          >
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700', letterSpacing: 0.5 }}>
              BECOME A MEMBER TODAY
            </Text>
          </TouchableOpacity>
        </View>

        <Divider />

        {/* ════════════════════════════════════════════
            8. DISTRICT WHAT? — about + photo gallery
           ════════════════════════════════════════════ */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: 0 }}>
          <SectionHeader title="District What?" onPress={() => navigation.navigate('About')} actionLabel="Learn More" />

          <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, fontWeight: '600', lineHeight: 22, marginBottom: SPACING.sm }}>
            District216 is a membership driven social club designed to promote positive fellowship,
            expanded consciousness, curated expert information, and collective experience.
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, lineHeight: 20, marginBottom: SPACING.lg }}>
            This physical & virtual space is designed for members — exceptional humans, teachers, artists,
            innovators, entrepreneurs, psychonauts, musicians — to co-create, collaborate, and recreate.
          </Text>

          {/* Photo gallery grid */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {GALLERY_IMAGES.slice(0, 6).map((img: any, i: number) => {
              const isLarge = i === 0 || i === 3;
              const w = isLarge ? (SCREEN_W - SPACING.lg * 2 - 6) : (SCREEN_W - SPACING.lg * 2 - 6) / 2;
              const h = isLarge ? 160 : 110;
              return (
                <Image
                  key={i}
                  source={img}
                  style={{ width: w, height: h, borderRadius: RADIUS.md }}
                  resizeMode="cover"
                />
              );
            })}
          </View>

          <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: SPACING.md, lineHeight: 18 }}>
            We have an online platform as well — check out our "Change Your Lens Series"
            video library of interviews and discussion panels.
          </Text>

          <TouchableOpacity
            style={{ marginTop: SPACING.md, borderWidth: 1, borderColor: 'rgba(50,16,252,0.4)', paddingVertical: 10, borderRadius: RADIUS.md, alignItems: 'center' }}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('About')}
          >
            <Text style={{ color: COLORS.primary, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 }}>LEARN MORE</Text>
          </TouchableOpacity>
        </View>

        <Divider />

        {/* ════════════════════════════════════════════
            9. FIND YOUR PEOPLE
           ════════════════════════════════════════════ */}
        <ImageBackground
          source={require('../../assets/gallery-crowd.jpg')}
          style={{ marginBottom: 0, marginTop: SECTION_GAP }}
          imageStyle={{ resizeMode: 'cover' }}
        >
          <LinearGradient
            colors={['rgba(13,6,40,0.9)', 'rgba(50,16,252,0.35)', 'rgba(13,6,40,0.95)']}
            style={{ padding: SPACING.xl, paddingVertical: SPACING.xxl, alignItems: 'center' }}
          >
            <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, textAlign: 'center', marginBottom: SPACING.md }}>
              Find Your People
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, lineHeight: 20, textAlign: 'center', maxWidth: SCREEN_W * 0.85 }}>
              Humans are in the midst of a confluence of paradigm shifts: political, technological,
              spiritual, and medical. The dogmatic systems that have ruled the land — dictating what to
              believe and how to behave — are constraining our collective consciousness.
              Psychedelics are the key to break free from these old, ingrained patterns of thought.
            </Text>
            <TouchableOpacity
              style={{ marginTop: SPACING.lg, backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: RADIUS.full }}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('Memberships')}
            >
              <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '700', letterSpacing: 0.8 }}>
                COMPARE MEMBERSHIP PLANS
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </ImageBackground>

        <Divider />

        {/* ════════════════════════════════════════════
            10. D216 NEWSLETTER
           ════════════════════════════════════════════ */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: 0 }}>
          <SectionHeader title="D216 Newsletter" />
          <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.cardBorder }}>
            <ImageBackground
              source={require('../../assets/gallery-stage.jpg')}
              style={{ height: 120 }}
            >
              <LinearGradient
                colors={['transparent', 'rgba(13,6,40,0.98)']}
                style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.lg }}
              >
                <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '700' }}>Stay Connected</Text>
              </LinearGradient>
            </ImageBackground>
            <View style={{ backgroundColor: COLORS.cardBg, padding: SPACING.lg }}>
              <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, lineHeight: 19, marginBottom: SPACING.md }}>
                Weekly events, updates, recaps & offers. Stay connected to the psychedelic ecosystem.
              </Text>
              <TouchableOpacity
                style={{ backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: RADIUS.md, alignItems: 'center' }}
                activeOpacity={0.8}
                onPress={() => Linking.openURL('https://www.district216.com/#newsletter')}
              >
                <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '700' }}>Subscribe on district216.com</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <Divider />

        {/* ════════════════════════════════════════════
            11. FOOTER
           ════════════════════════════════════════════ */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xxxl, alignItems: 'center' }}>
          <Image source={LOGO_ICON} style={{ width: 36, height: 36, marginBottom: 10, opacity: 0.4 }} resizeMode="contain" />

          <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700', marginBottom: 4 }}>District216</Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
            <Icon name="location" size={12} color={COLORS.textMuted} style={{ marginRight: 5 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>216 E. Gutierrez Street</Text>
          </View>
          <Text style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: SPACING.sm }}>Santa Barbara, CA 93101</Text>
          <TouchableOpacity onPress={() => Linking.openURL('tel:+18053805216')}>
            <Text style={{ color: COLORS.secondary, fontSize: 12, marginBottom: SPACING.md }}>(805) 380-5216</Text>
          </TouchableOpacity>

          {/* Quick links */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginBottom: SPACING.md }}>
            {[
              { label: 'Manifesto', url: 'https://www.district216.com/manifesto' },
              { label: 'Guidelines', url: 'https://www.district216.com/community-guidelines' },
              { label: 'TDH FAQs', url: 'https://www.district216.com/tdh-faqs' },
              { label: 'Contact', url: 'https://www.district216.com/contact' },
            ].map((link) => (
              <TouchableOpacity key={link.label} onPress={() => Linking.openURL(link.url)} activeOpacity={0.7}>
                <Text style={{ color: 'rgba(114,124,255,0.7)', fontSize: 11 }}>{link.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Social icons */}
          <View style={{ flexDirection: 'row', gap: 16, marginBottom: SPACING.lg }}>
            {[
              { icon: 'logo-instagram' as const, url: 'http://instagram.com/district216official' },
              { icon: 'logo-facebook' as const, url: 'https://www.facebook.com/District216/' },
              { icon: 'logo-twitter' as const, url: 'https://twitter.com/thedistrict216' },
              { icon: 'logo-youtube' as const, url: 'https://www.youtube.com/@district216official' },
              { icon: 'logo-linkedin' as const, url: 'https://www.linkedin.com/company/district216/' },
              { icon: 'logo-tiktok' as const, url: 'https://www.tiktok.com/@district216official' },
            ].map((s) => (
              <TouchableOpacity key={s.icon} onPress={() => Linking.openURL(s.url)} activeOpacity={0.7}>
                <Ionicons name={s.icon} size={20} color="rgba(255,255,255,0.4)" />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{ color: 'rgba(255,255,255,0.2)', fontSize: 10, textAlign: 'center', fontStyle: 'italic', marginBottom: 4 }}>
            "The trick was to surrender to the flow"
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.15)', fontSize: 9 }}>
            © 2026 District216 · All Rights Reserved
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
