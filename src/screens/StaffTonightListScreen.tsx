import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingScreen, HeaderBack, SearchBar, TabBar, StatsCard } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format, startOfDay } from 'date-fns';

export default function StaffTonightListScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const now = new Date();
      const markedEvents = await base44.entities.Event.filter({ is_tonight_list: true });
      if (markedEvents.length > 0) {
        const markedDate = new Date(markedEvents[0].date);
        if (markedDate >= startOfDay(now)) return markedEvents[0];
      }
      const allEvents = await base44.entities.Event.list('date', 100);
      const upcoming = allEvents
        .filter((e: any) => new Date(e.date) >= startOfDay(now))
        .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
      return upcoming[0] || null;
    },
    enabled: !!user,
  });

  const { data: volunteers = [] } = useQuery({
    queryKey: ['tonight-volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: comps = [] } = useQuery({
    queryKey: ['tonight-comps', tonightEvent?.id],
    queryFn: () => base44.entities.Comp.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: rsvps = [] } = useQuery({
    queryKey: ['tonight-rsvps', tonightEvent?.id],
    queryFn: () => base44.entities.RSVP.filter({ event_id: tonightEvent.id, status: 'going' }),
    enabled: !!tonightEvent,
  });

  const { data: guestEntries = [] } = useQuery({
    queryKey: ['tonight-guests', tonightEvent?.id],
    queryFn: () => base44.entities.GuestEntry.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['all-members'],
    queryFn: () => base44.entities.Member.list(),
    enabled: !!user,
  });

  const { data: checkIns = [] } = useQuery({
    queryKey: ['event-checkins', tonightEvent?.id],
    queryFn: () => base44.entities.EventCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const deleteVolunteerMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Volunteer.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tonight-volunteers'] }); Alert.alert('Removed'); },
  });

  const deleteCompMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Comp.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tonight-comps'] }); Alert.alert('Removed'); },
  });

  const deleteRsvpMutation = useMutation({
    mutationFn: (id: string) => base44.entities.RSVP.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tonight-rsvps'] }); Alert.alert('Removed'); },
  });

  const deleteGuestMutation = useMutation({
    mutationFn: async (guestId: string) => {
      const guest = guestEntries.find((g: any) => g.id === guestId);
      if (guest) {
        const member = members.find((m: any) => m.created_by === guest.member_email);
        if (member) {
          await base44.entities.Member.update(member.id, { guests_remaining: member.guests_remaining + 1 });
        }
      }
      return base44.entities.GuestEntry.delete(guestId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tonight-guests'] });
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      Alert.alert('Guest removed and pass restored');
    },
  });

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Tonight's List" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning || '#FFA500'} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.lg }}>
            Set an event as "Tonight's List" from Event Management
          </Text>
          <Button title="Go to Events" onPress={() => navigation.navigate('StaffEvents')} />
        </Card>
      </ScrollView>
    );
  }

  const getMemberForEmail = (email: string) => members.find((m: any) => m.created_by === email);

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
    return list.filter((item: any) => item[nameField]?.toLowerCase().includes(q) || item[emailField]?.toLowerCase().includes(q));
  };

  const filteredVolunteers = filterBySearch(volunteers, 'name');
  const filteredComps = filterBySearch(comps, 'name');
  const filteredMemberRsvps = filterBySearch(memberRsvps, 'user_name', 'user_email');
  const filteredEventbriteRsvps = filterBySearch(eventbriteRsvps, 'user_name', 'user_email');
  const filteredGuests = filterBySearch(guestEntries, 'guest_name');

  const totalCount = volunteers.length + comps.length + memberRsvps.length + eventbriteRsvps.length + guestEntries.length;
  const checkedInCount = checkIns.length + volunteers.filter((v: any) => v.status === 'checked_in').length + comps.filter((c: any) => c.status === 'checked_in').length;

  const renderPerson = (item: any, type: string, deleteMutation: any) => {
    const isCheckedIn = type === 'volunteer' ? item.status === 'checked_in' :
      type === 'comp' ? item.status === 'checked_in' :
      checkIns.some((c: any) => c.user_email === item.user_email);
    const name = type === 'guest' ? item.guest_name : type === 'member' || type === 'eventbrite' ? item.user_name : item.name;
    const sub = type === 'guest' ? `Guest of ${item.member_name}` : type === 'member' || type === 'eventbrite' ? item.user_email : item.email;

    return (
      <Card key={item.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontWeight: '600' }}>{name}</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{sub}</Text>
            {type === 'member' && (() => {
              const member = getMemberForEmail(item.user_email);
              if (member) {
                return (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginTop: SPACING.xs }}>
                    <Badge color={COLORS.primary}>{member.membership_tier}</Badge>
                    <Text style={{ color: COLORS.success, fontSize: 11 }}>{member.guests_remaining} guests left</Text>
                  </View>
                );
              }
              return null;
            })()}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs }}>
            {isCheckedIn ? (
              <Badge color={COLORS.success}>In</Badge>
            ) : (
              <Button title="Check In" size="sm" onPress={() => navigation.navigate('StaffCheckIn')} />
            )}
            <TouchableOpacity
              onPress={() => {
                Alert.alert('Remove', 'Remove from list?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
                ]);
              }}
            >
              <Icon name="delete" size={18} color={COLORS.error} style={{ padding: SPACING.xs }} />
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    );
  };

  const renderSection = (title: string, iconName: string, items: any[], type: string, deleteMutation: any) => {
    if (items.length === 0 && !searchQuery) return null;
    return (
      <View style={{ marginTop: SPACING.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
          <Icon name={iconName} size={20} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
            {title} ({items.length})
          </Text>
        </View>
        {items.length === 0 ? (
          <Card style={{ padding: SPACING.lg, alignItems: 'center' }}>
            <Text style={{ color: COLORS.textSecondary }}>No results for "{searchQuery}"</Text>
          </Card>
        ) : (
          items.map((item: any) => renderPerson(item, type, deleteMutation))
        )}
      </View>
    );
  };

  const showSection = (tab: string, type: string) => tab === 'all' || tab === type;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Tonight's List" onBack={() => navigation.goBack()} />

      {/* Event Info */}
      <Card variant="blue" style={{ marginBottom: SPACING.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm }}>
              <Icon name="calendar" size={14} color={COLORS.secondary} style={{ marginRight: 4 }} />
              <Text style={{ color: COLORS.secondary, fontSize: 13 }}>
                {format(new Date(tonightEvent.date), "EEEE, MMMM d, yyyy")}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              <Icon name="clock" size={14} color={COLORS.secondary} style={{ marginRight: 4 }} />
              <Text style={{ color: COLORS.secondary, fontSize: 13 }}>
                {format(new Date(tonightEvent.date), "h:mm a")}
              </Text>
            </View>
            {tonightEvent.location && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <Icon name="location" size={14} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>{tonightEvent.location}</Text>
              </View>
            )}
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: COLORS.white, fontSize: 32, fontWeight: 'bold' }}>{totalCount}</Text>
            <Text style={{ color: COLORS.secondary, fontSize: 11 }}>Expected</Text>
            <Text style={{ color: COLORS.success, fontSize: 24, fontWeight: 'bold', marginTop: SPACING.sm }}>{checkedInCount}</Text>
            <Text style={{ color: COLORS.success, fontSize: 11 }}>Checked In</Text>
          </View>
        </View>
      </Card>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search by name or email..." />

      {/* Category Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: SPACING.md, marginBottom: SPACING.sm }}>
        {[
          { key: 'all', label: `All (${totalCount})` },
          { key: 'volunteers', label: `Volunteers (${volunteers.length})` },
          { key: 'comps', label: `Comps (${comps.length})` },
          { key: 'members', label: `Members (${memberRsvps.length})` },
          { key: 'guests', label: `Guests (${guestEntries.length})` },
          { key: 'eventbrite', label: `Eventbrite (${eventbriteRsvps.length})` },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={{
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              borderRadius: RADIUS.full,
              backgroundColor: activeTab === tab.key ? COLORS.primary : COLORS.primary + '30',
              marginRight: SPACING.sm,
            }}
          >
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: activeTab === tab.key ? '600' : '400' }}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {showSection(activeTab, 'volunteers') && renderSection('Volunteers', 'handshake', filteredVolunteers, 'volunteer', deleteVolunteerMutation)}
      {showSection(activeTab, 'comps') && renderSection('Comps', 'gift', filteredComps, 'comp', deleteCompMutation)}
      {showSection(activeTab, 'members') && renderSection('Members', 'person', filteredMemberRsvps, 'member', deleteRsvpMutation)}
      {showSection(activeTab, 'guests') && renderSection('Member Guests', 'people', filteredGuests, 'guest', deleteGuestMutation)}
      {showSection(activeTab, 'eventbrite') && renderSection('Eventbrite', 'ticket', filteredEventbriteRsvps, 'eventbrite', deleteRsvpMutation)}

      {totalCount === 0 && (
        <Card style={{ padding: SPACING.xl, alignItems: 'center', marginTop: SPACING.xl }}>
          <Icon name="clipboard" size={48} color={COLORS.textSecondary} />
          <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No one on the list yet</Text>
        </Card>
      )}
    </ScrollView>
  );
}
