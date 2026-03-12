import React from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function StaffSyncScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const syncWordPressMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncWordPress', {}),
    onSuccess: () => { queryClient.invalidateQueries(); Alert.alert('WordPress sync completed!'); },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const syncCircleMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncCircleSo', {}),
    onSuccess: () => { queryClient.invalidateQueries(); Alert.alert('Circle.so sync completed!'); },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const syncEventbriteMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncEventbrite', {}),
    onSuccess: () => { queryClient.invalidateQueries(); Alert.alert('Eventbrite sync completed!'); },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const syncHumanitixMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncHumanitix', {}),
    onSuccess: () => { queryClient.invalidateQueries(); Alert.alert('Humanitix sync completed!'); },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const syncScheduledMutation = useMutation({
    mutationFn: () => base44.functions.invoke('scheduledSyncCircle', {}),
    onSuccess: () => { queryClient.invalidateQueries(); Alert.alert('Scheduled Circle sync completed!'); },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const SYNC_ITEMS = [
    {
      title: 'WordPress / WooCommerce',
      description: 'Sync member subscriptions, orders, and account data from WordPress/WooCommerce',
      icon: 'globe',
      color: COLORS.blue,
      mutation: syncWordPressMutation,
    },
    {
      title: 'Circle.so Community',
      description: 'Sync community members and activity from Circle.so',
      icon: 'circle',
      color: COLORS.purple,
      mutation: syncCircleMutation,
    },
    {
      title: 'Eventbrite',
      description: 'Import events and sync ticket/RSVP data from Eventbrite',
      icon: 'ticket',
      color: COLORS.orange,
      mutation: syncEventbriteMutation,
    },
    {
      title: 'Humanitix',
      description: 'Sync marquee event ticket data from Humanitix',
      icon: 'sparkles',
      color: COLORS.cyan,
      mutation: syncHumanitixMutation,
    },
    {
      title: 'Scheduled Circle Sync',
      description: 'Run the scheduled Circle.so community sync task manually',
      icon: 'alarm',
      color: COLORS.green,
      mutation: syncScheduledMutation,
    },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Sync Settings" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
        Manually trigger data synchronization with external services
      </Text>

      {SYNC_ITEMS.map((item) => (
        <Card key={item.title} style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <Icon name={item.icon} size={32} color={item.color} style={{ marginRight: SPACING.md }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{item.title}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs, marginBottom: SPACING.md }}>
                {item.description}
              </Text>
              <Button
                title={item.mutation.isPending ? 'Syncing...' : 'Sync Now'}
                onPress={() => item.mutation.mutate()}
                loading={item.mutation.isPending}
                variant="outline"
              />
            </View>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
