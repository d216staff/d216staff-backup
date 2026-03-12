import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, SearchBar, StatsCard, LoadingScreen } from '../components/ui/Common';

export default function AdminSubscriptionsScreen({ navigation }: any) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: subscriptions = [], isLoading } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: () => base44.entities.Subscription.list('-created_date', 200),
    enabled: !!user,
  });

  if (isLoading) return <LoadingScreen message="Loading Subscriptions..." />;

  const active = subscriptions.filter((s: any) => s.status === 'active');
  const inactive = subscriptions.filter((s: any) => s.status !== 'active');

  const filteredSubs = subscriptions.filter((s: any) =>
    !searchQuery ||
    s.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.plan_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Subscriptions" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Total" value={subscriptions.length} color={COLORS.primary} />
        <StatsCard title="Active" value={active.length} color={COLORS.success} />
        <StatsCard title="Inactive" value={inactive.length} color={COLORS.textMuted} />
      </View>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search subscriptions..." />

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginTop: SPACING.lg, marginBottom: SPACING.md }}>
        Subscriptions ({filteredSubs.length})
      </Text>

      {filteredSubs.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Text style={{ color: COLORS.textSecondary }}>No subscriptions found</Text>
        </Card>
      ) : (
        filteredSubs.map((sub: any) => (
          <Card key={sub.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontWeight: '600' }}>{sub.user_email || sub.user_name || 'Unknown'}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                  {sub.plan_name || 'No plan'}
                </Text>
              </View>
              <Badge color={sub.status === 'active' ? COLORS.success : COLORS.textMuted}>
                {sub.status}
              </Badge>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}
