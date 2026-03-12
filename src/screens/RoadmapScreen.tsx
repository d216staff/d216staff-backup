import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const ROADMAP_ITEMS = [
  {
    status: 'completed',
    title: 'Event Management System',
    description: 'Create, manage, and sync events across platforms',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'Member Check-In Station',
    description: 'QR code, PIN, and search-based check-in system',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'Volunteer & Comp Management',
    description: 'Track volunteers, comps, and guest entries',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'WordPress/WooCommerce Integration',
    description: 'Sync member subscriptions and orders',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'Circle.so Community Integration',
    description: 'Sync community members and spaces',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'Eventbrite & Humanitix Integration',
    description: 'Import events and sync ticket data from both platforms',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'Native Mobile App',
    description: 'React Native app with 35 screens, Supabase backend',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'Google Calendar Integration',
    description: 'Add D216 events directly to Google Calendar',
    icon: 'check-circle',
  },
  {
    status: 'completed',
    title: 'QR Code Scanner',
    description: 'Camera-based QR scanning for fast event check-in',
    icon: 'check-circle',
  },
  {
    status: 'in-progress',
    title: 'App Store Launch',
    description: 'Publishing to iOS App Store and Google Play',
    icon: 'sync',
  },
  {
    status: 'planned',
    title: 'Push Notifications',
    description: 'Real-time alerts for events, check-ins, and updates',
    icon: 'clipboard',
  },
  {
    status: 'planned',
    title: 'Offline Mode',
    description: 'Work without internet, sync when reconnected',
    icon: 'clipboard',
  },
  {
    status: 'planned',
    title: 'In-App Payments',
    description: 'Authorize.net integration for memberships and door sales',
    icon: 'clipboard',
  },
  {
    status: 'planned',
    title: 'Advanced Analytics',
    description: 'Detailed insights on events and member engagement',
    icon: 'clipboard',
  },
  {
    status: 'planned',
    title: 'AI Concierge',
    description: 'Smart event recommendations and member assistance',
    icon: 'clipboard',
  },
];

export default function RoadmapScreen({ navigation }: any) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Roadmap" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
        What we've built and what's coming next for D216
      </Text>

      {ROADMAP_ITEMS.map((item, index) => (
        <Card
          key={index}
          style={{
            marginBottom: SPACING.md,
            padding: SPACING.md,
            borderLeftWidth: 3,
            borderLeftColor: item.status === 'completed' ? COLORS.success :
              item.status === 'in-progress' ? COLORS.warning : COLORS.textMuted,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <Icon name={item.icon} size={20} color={
              item.status === 'completed' ? COLORS.success :
              item.status === 'in-progress' ? COLORS.warning : COLORS.textMuted
            } style={{ marginRight: SPACING.md }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }}>{item.title}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 2 }}>{item.description}</Text>
              <Text style={{
                color: item.status === 'completed' ? COLORS.success :
                  item.status === 'in-progress' ? COLORS.warning : COLORS.textMuted,
                fontSize: 11,
                fontWeight: '600',
                textTransform: 'uppercase',
                marginTop: SPACING.xs,
              }}>
                {item.status.replace('-', ' ')}
              </Text>
            </View>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
