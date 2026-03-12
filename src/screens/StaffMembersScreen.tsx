import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { HeaderBack, SearchBar, StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function StaffMembersScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTier, setFilterTier] = useState('all');

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['staff-members'],
    queryFn: () => base44.entities.Member.list('-created_date', 500),
    enabled: !!user,
  });

  const syncWordPressMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncWordPress', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('WordPress/WooCommerce sync completed!');
    },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const syncCircleMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncCircleSo', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('Circle.so sync completed!');
    },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  if (isLoading) return <LoadingScreen message="Loading Members..." />;

  const TIERS = ['all', 'INITIATE', 'ACOLYTE', 'ADEPT', 'ARCHON'];

  const filteredMembers = members.filter((m: any) => {
    const matchesSearch = !searchQuery ||
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.created_by?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTier = filterTier === 'all' || m.membership_tier === filterTier;
    return matchesSearch && matchesTier;
  });

  const tierCounts: Record<string, number> = {};
  members.forEach((m: any) => {
    const tier = m.membership_tier || 'none';
    tierCounts[tier] = (tierCounts[tier] || 0) + 1;
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Member Management" onBack={() => navigation.goBack()} />

      {/* Stats */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Total" value={members.length} subtitle="members" color={COLORS.primary} />
        <StatsCard title="Active" value={members.filter((m: any) => m.membership_tier).length} subtitle="subscribed" color={COLORS.success} />
      </View>

      {/* Sync Actions */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button
          title="Sync WordPress"
          variant="outline"
          onPress={() => syncWordPressMutation.mutate()}
          loading={syncWordPressMutation.isPending}
          style={{ flex: 1 }}
        />
        <Button
          title="Sync Circle"
          variant="outline"
          onPress={() => syncCircleMutation.mutate()}
          loading={syncCircleMutation.isPending}
          style={{ flex: 1 }}
        />
      </View>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search members..." />

      {/* Tier Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: SPACING.md, marginBottom: SPACING.lg }}>
        {TIERS.map((tier) => (
          <TouchableOpacity
            key={tier}
            onPress={() => setFilterTier(tier)}
            style={{
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              borderRadius: RADIUS.full,
              backgroundColor: filterTier === tier ? COLORS.primary : COLORS.primary + '30',
              marginRight: SPACING.sm,
            }}
          >
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: filterTier === tier ? '600' : '400', textTransform: 'capitalize' }}>
              {tier === 'all' ? `All (${members.length})` : `${tier} (${tierCounts[tier] || 0})`}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Member List */}
      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>
        Members ({filteredMembers.length})
      </Text>

      {filteredMembers.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Text style={{ color: COLORS.textSecondary }}>No members found</Text>
        </Card>
      ) : (
        filteredMembers.slice(0, 50).map((member: any) => (
          <Card key={member.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 15 }}>
                  {member.name || 'Unnamed'}
                </Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                  {member.created_by}
                </Text>
                <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.xs }}>
                  {member.membership_tier && (
                    <Badge color={COLORS.primary}>{member.membership_tier}</Badge>
                  )}
                  {member.circle_member_id && (
                    <Badge color={COLORS.cyan}>Circle</Badge>
                  )}
                  {member.wordpress_user_id && (
                    <Badge color={COLORS.blue}>WP</Badge>
                  )}
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                  Guests: {member.guests_remaining || 0}
                </Text>
                {member.events_attended != null && (
                  <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                    Events: {member.events_attended}
                  </Text>
                )}
              </View>
            </View>
          </Card>
        ))
      )}

      {filteredMembers.length > 50 && (
        <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.md }}>
          Showing first 50 of {filteredMembers.length} members
        </Text>
      )}
    </ScrollView>
  );
}
