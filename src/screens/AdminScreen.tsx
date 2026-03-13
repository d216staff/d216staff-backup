import React, { useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { HeaderBack, StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function AdminScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: members = [] } = useQuery({
    queryKey: ['admin-members'],
    queryFn: () => base44.entities.Member.list(),
    enabled: !!user,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => base44.entities.Event.list(),
    enabled: !!user,
  });

  const { data: settings } = useQuery({
    queryKey: ['app-settings'],
    queryFn: async () => {
      const s = await base44.entities.AppSettings.list();
      return s[0] || null;
    },
    enabled: !!user,
  });

  const activeMemberships = members.filter((m: any) => m.membership_tier).length;

  const ADMIN_SECTIONS = [
    { title: 'Staff Dashboard', screen: 'StaffDashboard', icon: 'bar-chart', desc: 'Full operations center' },
    { title: 'Subscription Plans', screen: 'AdminPlans', icon: 'card', desc: 'Manage membership plans' },
    { title: 'Subscriptions', screen: 'AdminSubscriptions', icon: 'clipboard', desc: 'View active subscriptions' },
    { title: 'Media Library', screen: 'MediaLibrary', icon: 'folder', desc: 'Upload & manage files' },
    { title: 'Journal / Articles', screen: 'Journal', icon: 'document-text', desc: 'Create & edit articles' },
    { title: 'Video Management', screen: 'Videos', icon: 'video', desc: 'Add & manage videos' },
    { title: 'Shop & Products', screen: 'Shop', icon: 'bag', desc: 'Products, orders & inventory' },
    { title: 'Members', screen: 'StaffMembers', icon: 'people', desc: 'Manage member roles & tiers' },
    { title: 'Vendors', screen: 'StaffVendors', icon: 'business', desc: 'Vendor management' },
    { title: 'Venues', screen: 'StaffVenues', icon: 'location', desc: 'Venue management' },
    { title: 'Volunteers', screen: 'StaffVolunteers', icon: 'hand-left', desc: 'Volunteer signups & comps' },
    { title: 'Sync Settings', screen: 'StaffSync', icon: 'sync', desc: 'External service sync' },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Admin Panel" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.xl }}>
        <StatsCard title="Members" value={members.length} subtitle="total" color={COLORS.primary} />
        <StatsCard title="Active" value={activeMemberships} subtitle="subscribed" color={COLORS.success} />
        <StatsCard title="Events" value={events.length} subtitle="total" color={COLORS.purple} />
      </View>

      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>Admin Controls</Text>

      {ADMIN_SECTIONS.map((section) => (
        <Card
          key={section.screen}
          style={{ marginBottom: SPACING.md, padding: SPACING.lg }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name={section.icon} size={32} color={COLORS.primary} style={{ marginRight: SPACING.md }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>{section.title}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 2 }}>{section.desc}</Text>
            </View>
            <Button title="" size="sm" variant="outline" onPress={() => navigation.navigate(section.screen)}>
              <Icon name="forward" size={16} color={COLORS.white} />
            </Button>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
