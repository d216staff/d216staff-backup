import React, { useState, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Share, TextInput } from 'react-native';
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
  const [guestName, setGuestName] = useState('');
  const [ticketPrice, setTicketPrice] = useState('15');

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

  // Free door entry (comp/guest list)
  const generateFreeMutation = useMutation({
    mutationFn: async () => {
      const pin = Math.floor(10000 + Math.random() * 90000).toString();
      const name = guestName.trim() || `Door Guest #${pin}`;
      const rsvp = await base44.entities.RSVP.create({
        event_id: tonightEvent.id,
        user_email: `door-${pin}@door-sale.local`,
        user_name: name,
        status: 'going',
        pin,
        source: 'door_sale',
        rsvp_date: new Date().toISOString(),
      });
      return rsvp;
    },
    onSuccess: (rsvp: any) => {
      setGuestName('');
      queryClient.invalidateQueries({ queryKey: ['door-rsvps'] });
      Alert.alert('Guest Added', `PIN: ${rsvp.pin}\nName: ${rsvp.user_name}\n\nShare this PIN for check-in.`);
    },
  });

  // Paid door entry → navigate to checkout
  const handlePaidEntry = () => {
    const price = parseFloat(ticketPrice);
    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid Price', 'Enter a valid ticket price.');
      return;
    }
    const name = guestName.trim() || 'Door Sale Guest';
    navigation.navigate('Checkout', {
      type: 'shop',
      items: [{
        id: `door-${Date.now()}`,
        name: `${tonightEvent.title} — Door Ticket (${name})`,
        price,
        quantity: 1,
      }],
      amount: price,
    });
  };

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Door Sales" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning || '#FFA500'} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', marginBottom: SPACING.lg }}>
            Mark an event as "Tonight's List" from Staff Events to enable door sales.
          </Text>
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
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm }}>
          <Icon name="calendar" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
          <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
            {format(new Date(tonightEvent.date), "MMM d, yyyy 'at' h:mm a")}
          </Text>
        </View>
      </Card>

      {/* Stats */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Door Sales" value={doorSalesTotal} subtitle="total" color={COLORS.orange} />
        <StatsCard title="Checked In" value={checkedIn} subtitle="guests" color={COLORS.success} />
        <StatsCard title="Pending" value={doorSalesTotal - checkedIn} subtitle="guests" color={COLORS.warning} />
      </View>

      {/* New Door Sale */}
      <Card style={{ marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700', marginBottom: SPACING.md }}>
          New Door Entry
        </Text>
        <View style={{ marginBottom: SPACING.md }}>
          <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Guest Name (optional)
          </Text>
          <TextInput
            value={guestName}
            onChangeText={setGuestName}
            placeholder="Guest name"
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="words"
            style={{
              backgroundColor: COLORS.inputBg,
              borderWidth: 1, borderColor: COLORS.inputBorder,
              borderRadius: RADIUS.md,
              padding: SPACING.md,
              color: COLORS.white, fontSize: 14,
            }}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              title="Free Entry"
              variant="outline"
              onPress={() => generateFreeMutation.mutate()}
              loading={generateFreeMutation.isPending}
              fullWidth
            />
          </View>
          <View style={{ flex: 1, flexDirection: 'row', gap: SPACING.xs }}>
            <View style={{ width: 70 }}>
              <TextInput
                value={ticketPrice}
                onChangeText={setTicketPrice}
                keyboardType="decimal-pad"
                style={{
                  backgroundColor: COLORS.inputBg,
                  borderWidth: 1, borderColor: COLORS.inputBorder,
                  borderRadius: RADIUS.md, padding: SPACING.md,
                  color: COLORS.white, fontSize: 14, textAlign: 'center',
                }}
                placeholder="$"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title={`Charge $${ticketPrice}`}
                onPress={handlePaidEntry}
                fullWidth
              />
            </View>
          </View>
        </View>
      </Card>

      {/* Door Sale List */}
      <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '700', marginBottom: SPACING.md }}>
        Door Entries
      </Text>

      {doorSaleRsvps.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="ticket" size={36} color={COLORS.textSecondary} />
          <Text style={{ color: COLORS.white, fontSize: 14, marginTop: SPACING.md }}>No door entries yet</Text>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', fontSize: 12, marginTop: SPACING.sm }}>
            Add walk-in guests above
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
                    <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }}>
                      {rsvp.user_name}
                    </Text>
                    {isCheckedIn && <Badge color={COLORS.success}>In</Badge>}
                  </View>
                  <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>
                    PIN: {rsvp.pin} · {format(new Date(rsvp.rsvp_date || rsvp.created_date), "h:mm a")}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    Share.share({
                      message: `D216 Event - ${tonightEvent.title}\nGuest: ${rsvp.user_name}\nPIN: ${rsvp.pin}\nShow this at check-in.`,
                    });
                  }}
                  style={{ padding: SPACING.sm }}
                >
                  <Icon name="share" size={18} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}
