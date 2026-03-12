import React from 'react';
import { View, Text, ScrollView, TextInput, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, StatsCard, SearchBar, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function EventCheckInAdminScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = React.useState('');

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    enabled: !!user,
  });

  const { data: checkIns = [], isLoading } = useQuery({
    queryKey: ['admin-checkins', tonightEvent?.id],
    queryFn: () => base44.entities.EventCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Check-In Admin" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning || '#FFA500'} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md }}>No Event Selected</Text>
        </Card>
      </ScrollView>
    );
  }

  const filteredCheckIns = checkIns.filter((c: any) =>
    !searchQuery ||
    c.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.user_email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Check-In Admin" onBack={() => navigation.goBack()} />

      <Card variant="blue" style={{ marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
          {format(new Date(tonightEvent.date), "MMM d, yyyy 'at' h:mm a")}
        </Text>
      </Card>

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Total" value={checkIns.length} subtitle="check-ins" color={COLORS.success} />
      </View>

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button title="Check-In Station" onPress={() => navigation.navigate('StaffCheckIn')} style={{ flex: 1 }} />
        <Button title="Kiosk Mode" variant="outline" onPress={() => navigation.navigate('EventCheckInKiosk')} style={{ flex: 1 }} />
      </View>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search check-ins..." />

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginTop: SPACING.lg, marginBottom: SPACING.md }}>
        Check-In Log ({filteredCheckIns.length})
      </Text>

      {filteredCheckIns.map((checkIn: any) => (
        <Card key={checkIn.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600' }}>{checkIn.user_name}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{checkIn.user_email}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: COLORS.success, fontSize: 12 }}>
                {checkIn.check_in_time ? format(new Date(checkIn.check_in_time), 'h:mm a') : 'N/A'}
              </Text>
              {checkIn.check_in_method && (
                <Badge color={COLORS.primary}>{checkIn.check_in_method}</Badge>
              )}
            </View>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
