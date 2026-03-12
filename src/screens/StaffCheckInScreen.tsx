import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingScreen, HeaderBack, SearchBar, TabBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function StaffCheckInScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [checkInMethod, setCheckInMethod] = useState('search');
  const [pinInput, setPinInput] = useState('');

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    enabled: !!user,
  });

  const { data: volunteers = [] } = useQuery({
    queryKey: ['volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: comps = [] } = useQuery({
    queryKey: ['comps', tonightEvent?.id],
    queryFn: () => base44.entities.Comp.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: rsvps = [] } = useQuery({
    queryKey: ['rsvps', tonightEvent?.id],
    queryFn: () => base44.entities.RSVP.filter({ event_id: tonightEvent.id, status: { $ne: 'canceled' } }),
    enabled: !!tonightEvent,
  });

  const { data: vendorCheckIns = [] } = useQuery({
    queryKey: ['vendor-checkins', tonightEvent?.id],
    queryFn: () => base44.entities.VendorCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent && tonightEvent.event_type === 'marquee',
  });

  const { data: allMembers = [] } = useQuery({
    queryKey: ['all-members-for-checkin'],
    queryFn: () => base44.entities.Member.list(),
    enabled: !!user && !!tonightEvent,
  });

  const { data: eventCheckIns = [] } = useQuery({
    queryKey: ['event-check-ins', tonightEvent?.id],
    queryFn: () => base44.entities.EventCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
    staleTime: 10000,
  });

  const checkInVolunteerMutation = useMutation({
    mutationFn: ({ id }: any) => base44.entities.Volunteer.update(id, {
      status: 'checked_in',
      check_in_time: new Date().toISOString(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      Alert.alert('Success', 'Volunteer checked in');
    },
  });

  const checkInCompMutation = useMutation({
    mutationFn: ({ id }: any) => base44.entities.Comp.update(id, {
      status: 'checked_in',
      check_in_time: new Date().toISOString(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comps'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      Alert.alert('Success', 'Comp checked in');
    },
  });

  const checkInVendorMutation = useMutation({
    mutationFn: ({ id }: any) => base44.entities.VendorCheckIn.update(id, {
      status: 'checked_in',
      check_in_time: new Date().toISOString(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-checkins'] });
      Alert.alert('Success', 'Vendor checked in');
    },
  });

  const checkInRSVPMutation = useMutation({
    mutationFn: async (rsvp: any) => {
      await base44.entities.EventCheckIn.create({
        event_id: tonightEvent.id,
        user_email: rsvp.user_email,
        user_name: rsvp.user_name,
        check_in_time: new Date().toISOString(),
        check_in_method: checkInMethod === 'pin' ? 'manual' : 'manual',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['rsvps'] });
      Alert.alert('Success', 'Checked in successfully');
      setPinInput('');
    },
  });

  const checkInGuestMutation = useMutation({
    mutationFn: async ({ memberEmail, guestName }: any) => {
      const member = allMembers.find((m: any) => m.created_by === memberEmail);
      if (!member) throw new Error('Member not found');
      if (member.guests_remaining <= 0) throw new Error('No guest passes remaining');

      await base44.entities.GuestEntry.create({
        event_id: tonightEvent.id,
        member_email: memberEmail,
        member_name: member.name || member.created_by,
        guest_name: guestName,
        check_in_time: new Date().toISOString(),
        status: 'checked_in',
      });

      await base44.entities.Member.update(member.id, {
        guests_remaining: member.guests_remaining - 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guest-entries'] });
      queryClient.invalidateQueries({ queryKey: ['all-members-for-checkin'] });
      Alert.alert('Success', 'Guest checked in and pass deducted');
    },
    onError: (error: any) => Alert.alert('Error', error.message),
  });

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingTop: SPACING.xl }}>
        <HeaderBack title="Check-In Station" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.secondary} style={{ marginBottom: SPACING.md }} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.lg }}>
            Please select an event as "Tonight's List" from Event Management
          </Text>
          <Button title="Go to Event Management" onPress={() => navigation.navigate('StaffEvents')} />
        </Card>
      </ScrollView>
    );
  }

  const getMemberForEmail = (email: string) => allMembers.find((m: any) => m.created_by === email);

  const memberRsvps = rsvps.filter((r: any) => {
    const member = getMemberForEmail(r.user_email);
    return member && member.membership_tier;
  });

  const eventbriteRsvps = rsvps.filter((r: any) => {
    const member = getMemberForEmail(r.user_email);
    return !member || !member.membership_tier;
  });

  const filterBySearch = (list: any[], nameField: string, emailField = 'email') => {
    if (!searchQuery) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((item: any) =>
      item[nameField]?.toLowerCase().includes(q) ||
      item[emailField]?.toLowerCase().includes(q)
    );
  };

  const filteredVolunteers = filterBySearch(volunteers, 'name');
  const filteredComps = filterBySearch(comps, 'name');
  const filteredMembers = filterBySearch(memberRsvps, 'user_name', 'user_email');
  const filteredEventbriteRSVPs = filterBySearch(eventbriteRsvps, 'user_name', 'user_email');
  const filteredVendors = filterBySearch(vendorCheckIns, 'vendor_name', 'contact_person');

  const handlePinCheckIn = () => {
    if (!pinInput || pinInput.length !== 5) {
      Alert.alert('Error', 'Please enter a valid 5-digit PIN');
      return;
    }
    const rsvp = rsvps.find((r: any) => r.pin === pinInput);
    if (rsvp) {
      checkInRSVPMutation.mutate(rsvp);
    } else {
      Alert.alert('Error', 'Invalid PIN');
    }
  };

  const renderCheckInItem = (item: any, type: string, onCheckIn: () => void, isCheckedIn: boolean) => (
    <Card key={item.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 15 }}>
            {type === 'vendor' ? item.vendor_name : item.name || item.user_name}
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
            {type === 'vendor' ? item.contact_person : item.email || item.user_email}
          </Text>
          {item.role && <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>{item.role}</Text>}
          {item.reason && <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>{item.reason}</Text>}
        </View>
        <Button
            title={isCheckedIn ? 'Checked In' : 'Check In'}
          onPress={onCheckIn}
          variant={isCheckedIn ? 'outline' : 'primary'}
          size="sm"
          disabled={isCheckedIn}
        />
      </View>
    </Card>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Check-In Station" onBack={() => navigation.goBack()} />

      {/* Event Info */}
      <Card variant="blue" style={{ marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
        <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="calendar" size={13} color={COLORS.secondary} style={{ marginRight: 4 }} />
            <Text style={{ color: COLORS.secondary, fontSize: 13 }}>{format(new Date(tonightEvent.date), 'MMM d, yyyy')}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="clock" size={13} color={COLORS.secondary} style={{ marginRight: 4 }} />
            <Text style={{ color: COLORS.secondary, fontSize: 13 }}>{format(new Date(tonightEvent.date), 'h:mm a')}</Text>
          </View>
        </View>
        {tonightEvent.location && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <Icon name="location" size={13} color={COLORS.textMuted} style={{ marginRight: 4 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>{tonightEvent.location}</Text>
          </View>
        )}
      </Card>

      {/* Method Tabs */}
      <TabBar
        tabs={[
          { key: 'search', label: 'Search' },
          { key: 'pin', label: '# PIN' },
          { key: 'qr', label: 'QR Code' },
        ]}
        activeTab={checkInMethod}
        onTabChange={setCheckInMethod}
      />

      {checkInMethod === 'search' && (
        <View style={{ marginTop: SPACING.lg }}>
          <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search by name or email..." />

          {/* Volunteers */}
          {filteredVolunteers.length > 0 && (
            <View style={{ marginTop: SPACING.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
                <Icon name="handshake" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                  Volunteers ({filteredVolunteers.length})
                </Text>
              </View>
              {filteredVolunteers.map((v: any) =>
                renderCheckInItem(v, 'volunteer',
                  () => checkInVolunteerMutation.mutate({ id: v.id }),
                  v.status === 'checked_in')
              )}
            </View>
          )}

          {/* Comps */}
          {filteredComps.length > 0 && (
            <View style={{ marginTop: SPACING.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
                <Icon name="gift" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                  Comps ({filteredComps.length})
                </Text>
              </View>
              {filteredComps.map((c: any) =>
                renderCheckInItem(c, 'comp',
                  () => checkInCompMutation.mutate({ id: c.id }),
                  c.status === 'checked_in')
              )}
            </View>
          )}

          {/* Members */}
          {filteredMembers.length > 0 && (
            <View style={{ marginTop: SPACING.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
                <Icon name="person" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                  Members ({filteredMembers.length})
                </Text>
              </View>
              {filteredMembers.map((rsvp: any) => {
                const alreadyCheckedIn = eventCheckIns.some((c: any) => c.user_email === rsvp.user_email);
                const member = getMemberForEmail(rsvp.user_email);
                const guestsRemaining = member?.guests_remaining || 0;
                return (
                  <Card key={rsvp.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: COLORS.white, fontWeight: '600' }}>{rsvp.user_name}</Text>
                        <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{rsvp.user_email}</Text>
                        {guestsRemaining > 0 && (
                          <Text style={{ color: COLORS.success, fontSize: 11, marginTop: 2 }}>
                            {guestsRemaining} guest pass{guestsRemaining !== 1 ? 'es' : ''} remaining
                          </Text>
                        )}
                      </View>
                      <View style={{ flexDirection: 'row', gap: SPACING.xs }}>
                        {guestsRemaining > 0 && !alreadyCheckedIn && (
                          <Button
                            title="+ Guest"
                            variant="outline"
                            size="sm"
                            onPress={() => {
                              Alert.prompt('Guest Name', 'Enter guest name:', (guestName) => {
                                if (guestName) {
                                  checkInGuestMutation.mutate({ memberEmail: rsvp.user_email, guestName });
                                }
                              });
                            }}
                          />
                        )}
                        <Button
                            title={alreadyCheckedIn ? 'In' : 'Check In'}
                          onPress={() => checkInRSVPMutation.mutate(rsvp)}
                          variant={alreadyCheckedIn ? 'outline' : 'primary'}
                          size="sm"
                          disabled={alreadyCheckedIn}
                        />
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          {/* Eventbrite */}
          {filteredEventbriteRSVPs.length > 0 && (
            <View style={{ marginTop: SPACING.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
                <Icon name="ticket" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                  Eventbrite ({filteredEventbriteRSVPs.length})
                </Text>
              </View>
              {filteredEventbriteRSVPs.map((rsvp: any) => {
                const alreadyCheckedIn = eventCheckIns.some((c: any) => c.user_email === rsvp.user_email);
                return renderCheckInItem(rsvp, 'eventbrite',
                  () => checkInRSVPMutation.mutate(rsvp),
                  alreadyCheckedIn);
              })}
            </View>
          )}

          {/* Vendors */}
          {tonightEvent.event_type === 'marquee' && filteredVendors.length > 0 && (
            <View style={{ marginTop: SPACING.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
                <Icon name="cube" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                  Vendors ({filteredVendors.length})
                </Text>
              </View>
              {filteredVendors.map((v: any) =>
                renderCheckInItem(v, 'vendor',
                  () => checkInVendorMutation.mutate({ id: v.id }),
                  v.status === 'checked_in' || v.status === 'setup_complete')
              )}
            </View>
          )}
        </View>
      )}

      {checkInMethod === 'pin' && (
        <View style={{ marginTop: SPACING.lg, alignItems: 'center' }}>
          <Card style={{ padding: SPACING.xl, width: '100%', alignItems: 'center' }}>
            <Icon name="keypad" size={48} color={COLORS.white} style={{ marginBottom: SPACING.md }} />
            <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.sm }}>Enter PIN</Text>
            <Text style={{ color: COLORS.textSecondary, marginBottom: SPACING.lg, textAlign: 'center' }}>
              Guest should provide their 5-digit check-in PIN
            </Text>
            <TextInput
              value={pinInput}
              onChangeText={setPinInput}
              keyboardType="number-pad"
              maxLength={5}
              placeholder="00000"
              placeholderTextColor={COLORS.textMuted}
              style={{
                backgroundColor: COLORS.primary + '30',
                borderWidth: 1,
                borderColor: COLORS.primary + '60',
                borderRadius: RADIUS.lg,
                color: COLORS.white,
                fontSize: 36,
                textAlign: 'center',
                padding: SPACING.lg,
                width: '100%',
                letterSpacing: 12,
                marginBottom: SPACING.lg,
              }}
            />
              <Button title="Check In" onPress={handlePinCheckIn} style={{ width: '100%' }} />
          </Card>
        </View>
      )}

      {checkInMethod === 'qr' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
            <Icon name="camera" size={48} color={COLORS.white} style={{ marginBottom: SPACING.md }} />
            <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.sm }}>QR Code Scanner</Text>
            <Text style={{ color: COLORS.textSecondary, textAlign: 'center' }}>
              QR code scanning uses the device camera to scan RSVPs
            </Text>
          </Card>
        </View>
      )}
    </ScrollView>
  );
}
