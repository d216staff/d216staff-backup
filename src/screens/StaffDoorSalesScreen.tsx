import React, { useState, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Share } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, StatsCard } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function StaffDoorSalesScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    enabled: !!user,
  });

  const { data: rsvps = [] } = useQuery({
    queryKey: ['door-rsvps', tonightEvent?.id],
    queryFn: () => base44.entities.RSVP.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: checkIns = [] } = useQuery({
    queryKey: ['door-checkins', tonightEvent?.id],
    queryFn: () => base44.entities.EventCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const generateQRMutation = useMutation({
    mutationFn: async () => {
      const pin = Math.floor(10000 + Math.random() * 90000).toString();
      const rsvp = await base44.entities.RSVP.create({
        event_id: tonightEvent.id,
        user_email: `door-${pin}@door-sale.local`,
        user_name: `Door Sale #${pin}`,
        status: 'going',
        pin,
        source: 'door_sale',
        rsvp_date: new Date().toISOString(),
      });
      return rsvp;
    },
    onSuccess: (rsvp: any) => {
      queryClient.invalidateQueries({ queryKey: ['door-rsvps'] });
      Alert.alert('Door Sale Created', `PIN: ${rsvp.pin}\n\nShare this PIN with the guest for check-in.`);
    },
  });

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Door Sales" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning || '#FFA500'} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Button title="Go to Events" onPress={() => navigation.navigate('StaffEvents')} />
        </Card>
      </ScrollView>
    );
  }

  const doorSaleRsvps = rsvps.filter((r: any) => r.source === 'door_sale');
  const doorSalesTotal = doorSaleRsvps.length;
  const checkedIn = doorSaleRsvps.filter((r: any) =>
    checkIns.some((c: any) => c.user_email === r.user_email)
  ).length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Door Sales" onBack={() => navigation.goBack()} />

      {/* Event Info */}
      <Card variant="orange" style={{ marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm }}>
          <Icon name="calendar" size={13} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
          <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
            {format(new Date(tonightEvent.date), "MMM d, yyyy 'at' h:mm a")}
          </Text>
        </View>
      </Card>

      {/* Stats */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.xl }}>
        <StatsCard title="Door Sales" value={doorSalesTotal} subtitle="total" color={COLORS.orange} />
        <StatsCard title="Checked In" value={checkedIn} subtitle="guests" color={COLORS.success} />
        <StatsCard title="Pending" value={doorSalesTotal - checkedIn} subtitle="guests" color={COLORS.warning} />
      </View>

      {/* Generate Button */}
      <Button
        title="Generate Door Sale QR/PIN"
        onPress={() => generateQRMutation.mutate()}
        loading={generateQRMutation.isPending}
        style={{ marginBottom: SPACING.xl }}
      />

      {/* Door Sale List */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
        Door Sale Entries
      </Text>

      {doorSaleRsvps.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="ticket" size={48} color={COLORS.textSecondary} />
          <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No door sales yet</Text>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.sm }}>
            Generate a door sale QR code or PIN for walk-in guests
          </Text>
        </Card>
      ) : (
        doorSaleRsvps.map((rsvp: any) => {
          const isCheckedIn = checkIns.some((c: any) => c.user_email === rsvp.user_email);
          return (
            <Card key={rsvp.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 16 }}>
                      PIN: {rsvp.pin}
                    </Text>
                    {isCheckedIn && <Badge color={COLORS.success}>In</Badge>}
                  </View>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 4 }}>
                    Created {format(new Date(rsvp.rsvp_date || rsvp.created_date), "h:mm a")}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    Share.share({
                      message: `D216 Event - ${tonightEvent.title}\nYour PIN: ${rsvp.pin}\nShow this at check-in.`,
                    });
                  }}
                >
                  <Text style={{ color: COLORS.primary, fontSize: 16, padding: SPACING.sm }}><Icon name="share" size={16} color={COLORS.primary} /> Share</Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}
