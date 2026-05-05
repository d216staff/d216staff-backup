import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, ImageBackground, TextInput, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, addDays } from 'date-fns';
import { GUEST_LIMITS } from '../lib/membership';

const STAFF_SECTIONS = [
  { title: 'Community Chat', screen: 'Community', icon: 'chatbubbles', color: COLORS.secondary },
  { title: 'Check-In Station', screen: 'StaffCheckIn', icon: 'check-circle', color: COLORS.green },
  { title: 'QR Scanner', screen: 'EventScanner', icon: 'camera', color: COLORS.blue },
  { title: 'Venue Management', screen: 'StaffVenues', icon: 'location', color: COLORS.green },
  { title: 'Volunteer Mgmt', screen: 'StaffVolunteerManagement', icon: 'hand-raised', color: COLORS.purple },
  { title: 'Vendor Check-In', screen: 'StaffVendors', icon: 'cube', color: COLORS.cyan },
  { title: 'Vendor Mgmt', screen: 'VendorManagement', icon: 'storefront', color: COLORS.orange },
  { title: 'Admin', screen: 'Admin', icon: 'shield', color: COLORS.warning },
  { title: 'Sync Settings', screen: 'StaffSync', icon: 'sync', color: COLORS.gray },
];

export default function StaffDashboardScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showGuestInput, setShowGuestInput] = useState(false);
  const [guestNameInput, setGuestNameInput] = useState('');

  const { data: allEvents = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['all-staff-events'],
    queryFn: async () => { const { data, error } = await supabase.from('events').select('*').order('date', { ascending: false }).limit(100); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-list'],
    queryFn: async () => {
      const { data: flagged } = await supabase.from('events').select('*').eq('is_tonight_list', true).limit(1);
      if (flagged && flagged.length > 0 && new Date(flagged[0].date) >= startOfDay(new Date())) return flagged[0];
      const { data: all } = await supabase.from('events').select('*').order('date', { ascending: true }).limit(100);
      const upcoming = (all ?? []).filter((e: any) => new Date(e.date) >= startOfDay(new Date()));
      return upcoming.length > 0 ? upcoming[0] : null;
    },
    enabled: !!user,
  });

  // ── Self-check-in data ──
  const { data: myCheckIn } = useQuery({
    queryKey: ['my-check-in', tonightEvent?.id, user?.email],
    queryFn: async () => {
      const { data } = await supabase
        .from('event_check_ins').select('*')
        .eq('event_id', tonightEvent!.id)
        .eq('user_email', user!.email!)
        .is('checked_out_at', null)
        .limit(1);
      return data?.[0] ?? null;
    },
    enabled: !!tonightEvent && !!user?.email,
  });

  const { data: myMember } = useQuery({
    queryKey: ['my-member-record', user?.email],
    queryFn: async () => {
      const { data } = await supabase
        .from('members').select('*')
        .eq('created_by', user!.email!)
        .limit(1);
      return data?.[0] ?? null;
    },
    enabled: !!user?.email,
  });

  const { data: myGuestEntries = [] } = useQuery({
    queryKey: ['my-guest-entries', tonightEvent?.id, user?.email],
    queryFn: async () => {
      const { data } = await supabase
        .from('guest_entries').select('*')
        .eq('event_id', tonightEvent!.id)
        .eq('member_email', user!.email!);
      return data ?? [];
    },
    enabled: !!tonightEvent && !!user?.email,
  });

  const selfCheckInMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('event_check_ins').insert({
        event_id: tonightEvent!.id,
        user_email: user!.email,
        user_name: (user as any)?.full_name || user!.email,
        check_in_time: new Date().toISOString(),
        check_in_method: 'mobile_app',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-check-in'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      Alert.alert('Checked In!', "You're all set. Enjoy the event!");
    },
    onError: (err: any) => Alert.alert('Check-in Failed', err.message),
  });

  const addGuestMutation = useMutation({
    mutationFn: async (guestName: string) => {
      if (!myMember) throw new Error('No member record found');

      // Atomic increment + limit check (race-safe).
      const { error: rpcErr } = await supabase.rpc('increment_guests_used', { p_member_id: myMember.id });
      if (rpcErr) throw new Error(rpcErr.message);

      const { error: e1 } = await supabase.from('guest_entries').insert({
        event_id: tonightEvent!.id,
        member_email: user!.email,
        member_name: (user as any)?.full_name || user!.email,
        guest_name: guestName,
        check_in_time: new Date().toISOString(),
        status: 'checked_in',
      });
      if (e1) {
        await supabase.rpc('decrement_guests_used', { p_member_id: myMember.id });
        throw e1;
      }

      // Mirror to event_check_ins so analytics + counts pick it up.
      await supabase.from('event_check_ins').insert({
        event_id: tonightEvent!.id,
        user_email: `guest+${user!.email}+${Date.now()}@d216.local`,
        user_name: guestName,
        check_in_method: 'manual',
        check_in_time: new Date().toISOString(),
        notes: `Guest of ${(user as any)?.full_name || user!.email}`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-guest-entries'] });
      queryClient.invalidateQueries({ queryKey: ['my-member-record'] });
      setShowGuestInput(false);
      setGuestNameInput('');
      Alert.alert('Guest Added', 'Your guest has been checked in!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const amICheckedIn = !!myCheckIn;
  const myGuestLimit = myMember ? (GUEST_LIMITS[myMember.membership_tier] || 0) : 0;
  const myGuestsUsed = myMember?.guests_used_this_year || 0;
  const myGuestsRemaining = Math.max(0, myGuestLimit - myGuestsUsed);
  const isStaff = user && ['admin', 'manager', 'volunteer'].includes(user.role);

  if (isLoading) return <LoadingScreen message="Loading Staff Dashboard..." />;

  const now = new Date();
  const today = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);

  const todayEvents = allEvents.filter((e: any) => {
    const d = new Date(e.date);
    return d >= today && d <= todayEnd;
  });

  const thisWeekEvents = allEvents.filter((e: any) => {
    const d = new Date(e.date);
    return d >= weekStart && d <= weekEnd;
  });

  const upcomingEvents = allEvents.filter((e: any) => new Date(e.date) >= now)
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold', marginBottom: SPACING.sm }}>
        D216 Staff Dashboard
      </Text>
      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
        Event management and operations control center
      </Text>

      {/* Stats Row */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.xl }}>
        <StatsCard title="Today" value={todayEvents.length} subtitle="events" color={COLORS.primary} onPress={() => navigation.navigate('MainTabs', { screen: 'Events' })} />
        <StatsCard title="This Week" value={thisWeekEvents.length} subtitle="events" color={COLORS.purple} onPress={() => navigation.navigate('MainTabs', { screen: 'Events' })} />
        <StatsCard title="Upcoming" value={upcomingEvents.length} subtitle="total" color={COLORS.blue} onPress={() => navigation.navigate('MainTabs', { screen: 'Events' })} />
      </View>

      {/* ── Self Check-In Card ── */}
      {isStaff && tonightEvent && (
        <View style={{ marginBottom: SPACING.xl }}>
          <Card style={{
            borderWidth: 2,
            borderColor: amICheckedIn ? COLORS.green + '99' : COLORS.primary + '99',
            backgroundColor: amICheckedIn ? COLORS.green + '15' : COLORS.primary + '15',
            padding: SPACING.lg,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
              {/* Status icon */}
              <View style={{
                width: 56, height: 56, borderRadius: RADIUS.lg,
                backgroundColor: amICheckedIn ? COLORS.green + '30' : COLORS.primary + '30',
                alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon
                  name={amICheckedIn ? 'check-circle' : 'log-in'}
                  size={30}
                  color={amICheckedIn ? COLORS.green : COLORS.primary}
                />
              </View>

              {/* Info */}
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                  {amICheckedIn ? "You're Checked In!" : 'Check Yourself In'}
                </Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
                  {tonightEvent.title} — {format(new Date(tonightEvent.date), 'h:mm a')}
                </Text>
                {myMember?.membership_tier ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.xs }}>
                    <Badge color={COLORS.primary + '50'} textColor={COLORS.primary}>
                      {myMember.membership_tier.charAt(0).toUpperCase() + myMember.membership_tier.slice(1)} Member
                    </Badge>
                    {myGuestLimit > 0 && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                        {myGuestsRemaining}/{myGuestLimit} guest pass{myGuestLimit !== 1 ? 'es' : ''}
                      </Text>
                    )}
                  </View>
                ) : null}

                {/* Guest badges */}
                {myGuestEntries.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: SPACING.sm }}>
                    {myGuestEntries.map((g: any) => (
                      <Badge key={g.id} color={COLORS.green + '30'} textColor={COLORS.green}>
                        + {g.guest_name}
                      </Badge>
                    ))}
                  </View>
                )}
              </View>
            </View>

            {/* Action button(s) */}
            {!amICheckedIn ? (
              <TouchableOpacity
                onPress={() => selfCheckInMutation.mutate()}
                disabled={selfCheckInMutation.isPending}
                style={{
                  marginTop: SPACING.lg,
                  backgroundColor: COLORS.primary,
                  borderRadius: RADIUS.lg,
                  paddingVertical: 16,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: SPACING.sm,
                  opacity: selfCheckInMutation.isPending ? 0.6 : 1,
                }}
              >
                <Icon name="log-in" size={22} color={COLORS.white} />
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                  {selfCheckInMutation.isPending ? 'Checking In…' : "I'm Here!"}
                </Text>
              </TouchableOpacity>
            ) : (
              <View
                style={{
                  marginTop: SPACING.lg,
                  backgroundColor: COLORS.success + '20',
                  borderWidth: 1,
                  borderColor: COLORS.success + '40',
                  borderRadius: RADIUS.lg,
                  paddingVertical: 16,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: SPACING.sm,
                }}
              >
                <Icon name="checkmark-circle" size={22} color={COLORS.success} />
                <Text style={{ color: COLORS.success, fontSize: 18, fontWeight: 'bold' }}>
                  You're Checked In
                </Text>
              </View>
            )}

            {amICheckedIn && myGuestsRemaining > 0 && !showGuestInput && (
              <TouchableOpacity
                onPress={() => setShowGuestInput(true)}
                style={{
                  marginTop: SPACING.md,
                  borderWidth: 1,
                  borderColor: COLORS.green + '60',
                  borderRadius: RADIUS.lg,
                  paddingVertical: 14,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: SPACING.sm,
                }}
              >
                <Icon name="person-add" size={20} color={COLORS.green} />
                <Text style={{ color: COLORS.green, fontSize: 16, fontWeight: '600' }}>
                  Add Guest ({myGuestsRemaining} left)
                </Text>
              </TouchableOpacity>
            )}

            {/* Guest name input */}
            {showGuestInput && (
              <View style={{ marginTop: SPACING.md }}>
                <Text style={{ color: COLORS.green, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>
                  Guest's Full Name
                </Text>
                <TextInput
                  value={guestNameInput}
                  onChangeText={setGuestNameInput}
                  placeholder="Enter your guest's name…"
                  placeholderTextColor={COLORS.textMuted}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (guestNameInput.trim()) addGuestMutation.mutate(guestNameInput.trim());
                  }}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    borderWidth: 1,
                    borderColor: COLORS.green + '40',
                    borderRadius: RADIUS.md,
                    paddingHorizontal: SPACING.md,
                    paddingVertical: 12,
                    color: COLORS.white,
                    fontSize: 16,
                    marginBottom: SPACING.sm,
                  }}
                />
                <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
                  <TouchableOpacity
                    onPress={() => {
                      if (guestNameInput.trim()) addGuestMutation.mutate(guestNameInput.trim());
                    }}
                    disabled={addGuestMutation.isPending || !guestNameInput.trim()}
                    style={{
                      flex: 1,
                      backgroundColor: COLORS.green,
                      borderRadius: RADIUS.md,
                      paddingVertical: 12,
                      alignItems: 'center',
                      opacity: addGuestMutation.isPending || !guestNameInput.trim() ? 0.5 : 1,
                    }}
                  >
                    <Text style={{ color: COLORS.white, fontWeight: '600' }}>
                      {addGuestMutation.isPending ? 'Adding…' : 'Add Guest'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => { setShowGuestInput(false); setGuestNameInput(''); }}
                    style={{
                      paddingHorizontal: SPACING.lg,
                      paddingVertical: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: COLORS.textMuted }}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Card>
        </View>
      )}

      {/* Tonight's Event */}
      {tonightEvent && (
        <TouchableOpacity
          onPress={() => navigation.navigate('EventDetail', { event: tonightEvent })}
          style={{ marginBottom: SPACING.xl }}
        >
          <Card variant="yellow">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.warning, fontSize: 13, fontWeight: '600', marginBottom: SPACING.xs }}>
                  <Icon name="star" size={13} color={COLORS.warning} /> {new Date(tonightEvent.date) >= startOfDay(new Date()) && new Date(tonightEvent.date) <= endOfDay(new Date()) ? "TODAY'S EVENT" : 'NEXT EVENT'}
                </Text>
                <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
                  {tonightEvent.title}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm }}>
                  <Icon name="calendar" size={13} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                  <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
                    {format(new Date(tonightEvent.date), "EEEE, MMM d 'at' h:mm a")}
                  </Text>
                </View>
                {tonightEvent.location && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Icon name="location" size={13} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
                      {tonightEvent.location}
                    </Text>
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md }}>
                  <Badge color={COLORS.warning} textColor="#000">
                    {tonightEvent.event_type?.replace('_', ' ') || 'Event'}
                  </Badge>
                </View>
              </View>
              <Icon name="forward" size={22} color={COLORS.warning} />
            </View>
          </Card>
        </TouchableOpacity>
      )}

      {/* Staff Sections Grid */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
        Operations
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md }}>
        {STAFF_SECTIONS.map((section) => (
          <TouchableOpacity
            key={section.screen}
            onPress={() => navigation.navigate(section.screen)}
            style={{
              width: '47%',
              backgroundColor: COLORS.cardBg,
              borderWidth: 1,
              borderColor: section.color + '50',
              borderRadius: RADIUS.lg,
              padding: SPACING.lg,
            }}
          >
            <Icon name={section.icon} size={28} color={section.color} style={{ marginBottom: SPACING.sm }} />
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600' }}>{section.title}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Upcoming Events List */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
        Upcoming Events
      </Text>
      {upcomingEvents.slice(0, 5).map((event: any) => {
        const eventDate = new Date(event.date);
        return (
        <TouchableOpacity key={event.id} onPress={() => navigation.navigate('EventDetail', { event })} activeOpacity={0.8}>
          <Card style={{ marginBottom: SPACING.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {/* Thumbnail with date overlay */}
              <View style={{ width: 56, height: 56, borderRadius: RADIUS.sm, overflow: 'hidden', marginRight: SPACING.md, backgroundColor: COLORS.primary + '20' }}>
                {event.image_url ? (
                  <ImageBackground source={{ uri: event.image_url }} style={{ width: 56, height: 56, justifyContent: 'flex-end' }} resizeMode="cover">
                    <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 1, alignItems: 'center' }}>
                      <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 9, fontWeight: '700' }}>{format(eventDate, 'MMM d')}</Text>
                    </View>
                  </ImageBackground>
                ) : (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: COLORS.primary, fontSize: 15, fontWeight: '800' }}>{format(eventDate, 'd')}</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 9, fontWeight: '600', textTransform: 'uppercase' }}>{format(eventDate, 'MMM')}</Text>
                  </View>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{event.title}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                  {format(eventDate, "EEE, MMM d 'at' h:mm a")}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: SPACING.xs, alignItems: 'center' }}>
                <Badge color={event.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>
                  {event.event_type?.replace('_', ' ')}
                </Badge>
                {event.is_tonight_list && <Badge color={COLORS.warning}>Active</Badge>}
                <Icon name="forward" size={14} color={COLORS.textMuted} />
              </View>
            </View>
          </Card>
        </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
