import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function HomeScreen({ navigation }: any) {
  const { user } = useAuth();

  const { data: events = [] } = useQuery({
    queryKey: ['upcoming-events'],
    queryFn: async () => {
      const all = await base44.entities.Event.list('date', 50);
      return all.filter((e: any) => new Date(e.date) >= new Date());
    },
  });

  const { data: articles = [] } = useQuery({
    queryKey: ['latest-articles'],
    queryFn: () => base44.entities.Article.list('-created_date', 5),
  });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <View style={{ padding: SPACING.xl, paddingTop: SPACING.xxxl, alignItems: 'center' }}>
        <Image
          source={{ uri: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/ae526b554_LogoKitforDistrict216_Icon_White_111323.png' }}
          style={{ width: 64, height: 64, marginBottom: SPACING.lg }}
        />
        <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold', textAlign: 'center' }}>
          DISTRICT 216
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginTop: SPACING.sm }}>
          Elevating Culture. Building Community.
        </Text>
      </View>

      {/* Welcome */}
      {user && (
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg }}>
          <Card variant="highlighted">
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600' }}>
              Welcome, {user.full_name || user.email}
            </Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }}>
              {user.role === 'admin' ? 'Staff Access Enabled' : 'Member'}
            </Text>
          </Card>
        </View>
      )}

      {/* Quick Actions */}
      <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xl }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
          Quick Actions
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { title: 'Events', screen: 'Events', icon: 'calendar' },
            { title: 'Community', screen: 'Community', icon: 'chat' },
            { title: 'Videos', screen: 'Videos', icon: 'video' },
            { title: 'Memberships', screen: 'Memberships', icon: 'star' },
            { title: 'Shop', screen: 'Shop', icon: 'bag' },
            { title: 'Calendar', screen: 'GoogleCalendar', icon: 'calendar-filled' },
            ...(user?.role === 'admin' ? [{ title: 'Staff', screen: 'StaffDashboard', icon: 'settings' }] : []),
          ].map((item) => (
            <TouchableOpacity
              key={item.title}
              onPress={() => navigation.navigate(item.screen)}
              style={{
                backgroundColor: COLORS.cardBg,
                borderWidth: 1,
                borderColor: COLORS.cardBorder,
                borderRadius: RADIUS.lg,
                padding: SPACING.lg,
                marginRight: SPACING.md,
                alignItems: 'center',
                width: 90,
              }}
            >
              <Icon name={item.icon} size={28} color={COLORS.secondary} style={{ marginBottom: SPACING.sm }} />
              <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600', textAlign: 'center' }}>
                {item.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Upcoming Events */}
      <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md }}>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>Upcoming Events</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Events')}>
            <Text style={{ color: COLORS.primary, fontSize: 14 }}>
                View All <Icon name="forward" size={14} color={COLORS.primary} />
              </Text>
          </TouchableOpacity>
        </View>

        {events.slice(0, 5).map((event: any) => (
          <TouchableOpacity
            key={event.id}
            style={{ marginBottom: SPACING.md }}
            onPress={() => navigation.navigate('Events')}
          >
            <Card>
              <View style={{ flexDirection: 'row', gap: SPACING.md }}>
                {event.image_url && (
                  <Image
                    source={{ uri: event.image_url }}
                    style={{ width: 70, height: 70, borderRadius: RADIUS.md }}
                  />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }} numberOfLines={2}>
                    {event.title}
                  </Text>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: SPACING.xs }}>
                    {format(new Date(event.date), "MMM d, yyyy 'at' h:mm a")}
                  </Text>
                  {event.location && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Icon name="location" size={12} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
                        {event.location}
                      </Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm }}>
                    <Badge color={event.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>
                      {event.event_type?.replace('_', ' ') || 'Event'}
                    </Badge>
                  </View>
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        ))}

        {events.length === 0 && (
          <Card>
            <Text style={{ color: COLORS.textSecondary, textAlign: 'center', padding: SPACING.lg }}>
              No upcoming events
            </Text>
          </Card>
        )}
      </View>

      {/* Latest Articles */}
      <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xl }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
          Latest from the Journal
        </Text>
        {articles.slice(0, 3).map((article: any) => (
          <Card key={article.id} style={{ marginBottom: SPACING.md }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }}>{article.title}</Text>
            {article.category && (
              <Badge color={COLORS.primaryLight} style={{ marginTop: SPACING.sm }}>
                {article.category}
              </Badge>
            )}
          </Card>
        ))}
      </View>

      {/* Mission */}
      <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xxl }}>
        <Card variant="highlighted">
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.sm }}>
            Our Mission
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, lineHeight: 22 }}>
            District 216 is a community organization dedicated to elevating culture, fostering connection,
            and creating transformative experiences through art, music, wellness, and technology.
          </Text>
        </Card>
      </View>
    </ScrollView>
  );
}
