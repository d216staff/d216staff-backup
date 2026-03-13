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
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { LoadingScreen } from '../components/ui/Common';
import { format } from 'date-fns';

const { width: SCREEN_W } = Dimensions.get('window');

const FALLBACK_IMAGES = [
  require('../../assets/hero-event-1.jpg'),
  require('../../assets/hero-event-2.jpg'),
  require('../../assets/hero-event-3.jpg'),
  require('../../assets/community-event.png'),
];
const FALLBACK_ARTICLE = require('../../assets/community-event.png');
const LOGO = require('../../assets/logo-horizontal.png');

/* ── action shortcuts ──────────────────────────────── */
const QUICK_ACTIONS = [
  { title: 'Events',      screen: 'Events',         icon: 'calendar',        color: '#3b82f6' },
  { title: 'Community',   screen: 'Community',       icon: 'chat',            color: '#a855f7' },
  { title: 'Videos',      screen: 'Videos',          icon: 'video',           color: '#ef4444' },
  { title: 'Memberships', screen: 'Memberships',     icon: 'star',            color: '#f59e0b' },
  { title: 'Shop',        screen: 'Shop',            icon: 'bag',             color: '#22c55e' },
  { title: 'Calendar',    screen: 'GoogleCalendar',  icon: 'calendar-filled', color: '#06b6d4' },
];

const ADMIN_ACTION = { title: 'Staff', screen: 'StaffDashboard', icon: 'settings', color: '#ec4899' };

/* ── section header ────────────────────────────────── */
function SectionHeader({ title, onPress, actionLabel = 'View All' }: { title: string; onPress?: () => void; actionLabel?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md, paddingHorizontal: SPACING.lg }}>
      <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '700', letterSpacing: 0.3 }}>{title}</Text>
      {onPress && (
        <TouchableOpacity onPress={onPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ color: COLORS.secondary, fontSize: 12, fontWeight: '600' }}>
            {actionLabel} <Icon name="forward" size={10} color={COLORS.secondary} />
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

/* ══════════════════════════════════════════════════════
   HomeScreen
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
    queryFn: () => base44.entities.Article.list('-created_date', 5),
  });

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['upcoming-events'] });
    queryClient.invalidateQueries({ queryKey: ['latest-articles'] });
  }, [queryClient]);

  if (eventsLoading && articlesLoading) return <LoadingScreen message="Loading..." />;

  const nextEvent = events[0];
  const restEvents = events.slice(1, 5);
  const actions = [...QUICK_ACTIONS, ...(user?.role === 'admin' ? [ADMIN_ACTION] : [])];

  /* ── render ──────────────────────────────────────── */
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} tintColor={COLORS.primary} />}
      >
        {/* ─── HERO ─────────────────────────────────── */}
        <View style={{ height: 280 }}>
          <LinearGradient
            colors={['#0d0628', '#1a0d4a', '#2d1177', '#3210FC']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={{ flex: 1, paddingTop: insets.top + 12, paddingHorizontal: SPACING.lg }}
          >
            {/* Decorative glow circles */}
            <View
              style={{
                position: 'absolute', top: 30, right: -40,
                width: 200, height: 200, borderRadius: 100,
                backgroundColor: 'rgba(114, 124, 255, 0.12)',
              }}
            />
            <View
              style={{
                position: 'absolute', bottom: -30, left: -50,
                width: 180, height: 180, borderRadius: 90,
                backgroundColor: 'rgba(168, 85, 247, 0.10)',
              }}
            />

            {/* Logo at top */}
            <Image
              source={LOGO}
              style={{ width: 160, height: 44, marginBottom: SPACING.lg }}
              resizeMode="contain"
            />

            {/* Spacer to push content down a bit */}
            <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: SPACING.xl }}>
              {/* Greeting */}
              {user ? (
                <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, fontWeight: '500', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 }}>
                  Welcome back
                </Text>
              ) : null}

              <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: '800', letterSpacing: -0.3, marginBottom: 6 }}>
                {user ? (user.full_name || user.email?.split('@')[0]) : 'District 216'}
              </Text>

              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 15, fontWeight: '400', lineHeight: 21, maxWidth: SCREEN_W * 0.85 }}>
                Your Psychedelic Social Club — For Thinkers, Creators & Trailblazers
              </Text>

              {/* Role indicator */}
              {user?.role === 'admin' && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.success, marginRight: 6 }} />
                  <Text style={{ color: COLORS.success, fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                    Staff Access
                  </Text>
                </View>
              )}
            </View>
          </LinearGradient>
        </View>

        {/* ─── QUICK ACTIONS GRID ───────────────────── */}
        <View style={{ marginTop: -28, paddingHorizontal: SPACING.md, marginBottom: SPACING.lg }}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              backgroundColor: 'rgba(13, 6, 40, 0.85)',
              borderRadius: RADIUS.xl,
              borderWidth: 1,
              borderColor: 'rgba(50, 16, 252, 0.2)',
              padding: SPACING.sm,
              ...SHADOWS.md,
            }}
          >
            {actions.map((item) => {
              const colW = (SCREEN_W - SPACING.md * 2 - SPACING.sm * 2) / 4;
              return (
                <TouchableOpacity
                  key={item.title}
                  onPress={() => navigation.navigate(item.screen)}
                  activeOpacity={0.7}
                  style={{
                    width: colW,
                    alignItems: 'center',
                    paddingVertical: SPACING.md,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      backgroundColor: `${item.color}18`,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <Icon name={item.icon} size={20} color={item.color} />
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 10, fontWeight: '600', textAlign: 'center' }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ─── FEATURED NEXT EVENT ──────────────────── */}
        {nextEvent && (
          <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg }}>
            <SectionHeader title="Next Up" />
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('EventDetail', { eventId: nextEvent.id })}
            >
              <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(50,16,252,0.25)' }}>
                <ImageBackground
                  source={nextEvent.image_url ? { uri: nextEvent.image_url } : FALLBACK_IMAGES[0]}
                  style={{ height: 170 }}
                  imageStyle={{ borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl }}
                >
                  <LinearGradient
                    colors={['transparent', 'rgba(13,6,40,0.95)']}
                    style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
                  >
                    <Badge color={nextEvent.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>
                      {nextEvent.event_type?.replace('_', ' ') || 'Event'}
                    </Badge>
                  </LinearGradient>
                </ImageBackground>
                <View style={{ backgroundColor: 'rgba(13,6,40,0.85)', padding: SPACING.md }}>
                  <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700', marginBottom: 4 }} numberOfLines={2}>
                    {nextEvent.title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
                    <Icon name="calendar" size={11} color={COLORS.secondary} style={{ marginRight: 4 }} />
                    <Text style={{ color: COLORS.secondary, fontSize: 11, fontWeight: '500' }}>
                      {format(new Date(nextEvent.date), "EEE, MMM d 'at' h:mm a")}
                    </Text>
                  </View>
                  {nextEvent.location && (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Icon name="location" size={11} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 11 }} numberOfLines={1}>
                        {nextEvent.location}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* ─── UPCOMING EVENTS ──────────────────────── */}
        {restEvents.length > 0 && (
          <View style={{ marginBottom: SPACING.lg }}>
            <SectionHeader title="Coming Soon" onPress={() => navigation.navigate('Events')} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: SPACING.lg }}
            >
              {restEvents.map((event: any) => (
                <TouchableOpacity
                  key={event.id}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
                  style={{
                    width: SCREEN_W * 0.55,
                    marginRight: SPACING.md,
                    borderRadius: RADIUS.lg,
                    backgroundColor: COLORS.cardBg,
                    borderWidth: 1,
                    borderColor: COLORS.cardBorder,
                    overflow: 'hidden',
                  }}
                >
                  <ImageBackground
                    source={event.image_url ? { uri: event.image_url } : FALLBACK_IMAGES[(events.indexOf(event)) % FALLBACK_IMAGES.length]}
                    style={{ height: 100 }}
                    imageStyle={{ borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg }}
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(13,6,40,0.9)']}
                      style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.xs }}
                    >
                      {event.event_type && (
                        <Badge color={event.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>
                          {event.event_type.replace('_', ' ')}
                        </Badge>
                      )}
                    </LinearGradient>
                  </ImageBackground>
                  <View style={{ padding: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600', marginBottom: 3 }} numberOfLines={2}>
                      {event.title}
                    </Text>
                    <Text style={{ color: COLORS.secondary, fontSize: 10, fontWeight: '500' }}>
                      {format(new Date(event.date), 'MMM d · h:mm a')}
                    </Text>
                    {event.location && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 1 }} numberOfLines={1}>
                        {event.location}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {events.length === 0 && (
          <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg }}>
            <SectionHeader title="Events" onPress={() => navigation.navigate('Events')} />
            <Card>
              <Text style={{ color: COLORS.textSecondary, textAlign: 'center', fontSize: 12, paddingVertical: SPACING.md }}>
                No upcoming events — check back soon!
              </Text>
            </Card>
          </View>
        )}

        {/* ─── LATEST FROM JOURNAL ─────────────────── */}
        {articles.length > 0 && (
          <View style={{ marginBottom: SPACING.lg }}>
            <SectionHeader title="Latest from the Journal" onPress={() => navigation.navigate('Journal')} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: SPACING.lg }}
            >
              {articles.slice(0, 5).map((article: any, idx: number) => (
                <TouchableOpacity
                  key={article.id}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('Journal')}
                  style={{
                    width: SCREEN_W * 0.5,
                    marginRight: SPACING.md,
                    backgroundColor: COLORS.cardBg,
                    borderWidth: 1,
                    borderColor: COLORS.cardBorder,
                    borderRadius: RADIUS.lg,
                    overflow: 'hidden',
                  }}
                >
                  <ImageBackground
                    source={article.image_url ? { uri: article.image_url } : FALLBACK_IMAGES[(idx + 2) % FALLBACK_IMAGES.length]}
                    style={{ height: 80 }}
                    imageStyle={{ borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg }}
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(13,6,40,0.85)']}
                      style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.xs }}
                    >
                      {article.category && (
                        <Badge color={COLORS.primaryLight}>{article.category}</Badge>
                      )}
                    </LinearGradient>
                  </ImageBackground>
                  <View style={{ padding: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600' }} numberOfLines={2}>
                      {article.title}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ─── MEMBERSHIP CTA ──────────────────────── */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg }}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('Memberships')}>
            <LinearGradient
              colors={['rgba(50,16,252,0.3)', 'rgba(168,85,247,0.2)', 'rgba(13,6,40,0.9)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ borderRadius: RADIUS.xl, padding: SPACING.lg, borderWidth: 1, borderColor: 'rgba(168,85,247,0.3)' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
                <Icon name="star" size={16} color={COLORS.purple} style={{ marginRight: 6 }} />
                <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '700' }}>Become a Member</Text>
              </View>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, lineHeight: 16, marginBottom: SPACING.md }}>
                Access exclusive events, community forums, educational content, and concierge services.
              </Text>
              <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
                {[
                  { label: 'Online', color: COLORS.tierOnline },
                  { label: 'TDH', color: COLORS.tierTDH },
                  { label: 'Marquee', color: COLORS.tierMarquee },
                  { label: 'Business', color: COLORS.tierBusiness },
                ].map((t) => (
                  <View key={t.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.color, marginRight: 4 }} />
                    <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: '500' }}>{t.label}</Text>
                  </View>
                ))}
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* ─── MISSION ─────────────────────────────── */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xxl }}>
          <Card variant="highlighted">
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '700', marginBottom: SPACING.xs, letterSpacing: 0.3 }}>
              Our Mission
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, lineHeight: 18 }}>
              District 216 cultivates lively communities of psychedelics pioneers that exchange ideas,
              explore health innovations, author new policies, and grow the ecosystem into a mindful industry.
            </Text>
          </Card>
        </View>

        {/* ─── LOCATION FOOTER ─────────────────────── */}
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xxxl, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Icon name="location" size={11} color={COLORS.textMuted} style={{ marginRight: 4 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>
              216 E. Gutierrez Street, Santa Barbara, CA 93101
            </Text>
          </View>
          <Text style={{ color: 'rgba(114,124,255,0.4)', fontSize: 9, letterSpacing: 0.5 }}>
            For Thinkers, Creators & Trailblazers
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
