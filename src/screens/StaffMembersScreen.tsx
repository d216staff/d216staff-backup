import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, FlatList, TouchableOpacity, Alert, Modal, RefreshControl, Animated } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { KeyboardModalOverlay } from '../components/ui/KeyboardSheet';
import { PromptModal, PromptConfig } from '../components/ui/PromptModal';
import { HeaderBack, SearchBar, StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

// Normalized tier display names + colors
const TIER_DISPLAY: Record<string, { label: string; color: string }> = {
  online: { label: 'Online', color: COLORS.tierOnline },
  tdh: { label: 'TDH', color: COLORS.tierTDH },
  marquee: { label: 'Marquee', color: COLORS.tierMarquee },
  business: { label: 'Business', color: COLORS.tierBusiness },
};
const TIERS = ['all', 'online', 'tdh', 'marquee', 'business'];
const ROLES = ['member', 'volunteer', 'manager', 'admin'];
const ROLE_COLORS: Record<string, string> = {
  admin: COLORS.warning,
  manager: COLORS.blue,
  volunteer: COLORS.success,
  member: COLORS.gray,
};
const EMPTY_FORM = { name: '', email: '', phone: '', membership_tier: '', role: 'member', notes: '' };

// Quick Action Button — small circle icon
function QuickAction({ icon, color, onPress, label }: { icon: string; color: string; onPress: () => void; label?: string }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.6}
      style={{ alignItems: 'center', paddingHorizontal: 6 }}
    >
      <View style={{
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: color + '25', borderWidth: 1, borderColor: color + '60',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name={icon} size={14} color={color} />
      </View>
      {label && <Text style={{ color: COLORS.textMuted, fontSize: 9, marginTop: 2 }}>{label}</Text>}
    </TouchableOpacity>
  );
}

export default function StaffMembersScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTier, setFilterTier] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [showRolePicker, setShowRolePicker] = useState<any>(null);
  const [showTierPicker, setShowTierPicker] = useState<any>(null);
  const [filterCheckIn, setFilterCheckIn] = useState<'all' | 'checked_in' | 'not_checked_in' | 'has_ticket'>('all');
  // Cross-platform name prompt (Alert.prompt is iOS-only).
  const [prompt, setPrompt] = useState<PromptConfig | null>(null);

  useEffect(() => {
    if (route?.params?.openCreate) {
      setEditingMember(null);
      setForm({ ...EMPTY_FORM });
      setShowForm(true);
      navigation.setParams({ openCreate: undefined });
    }
  }, [route?.params?.openCreate]);

  const { data: members = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['staff-members'],
    queryFn: async () => { const { data, error } = await supabase.from('members').select('*').order('created_date', { ascending: false }).limit(500); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  // Load roles from users table (members table has no role column)
  const { data: usersData = [] } = useQuery({
    queryKey: ['users-roles'],
    queryFn: async (): Promise<{ email: string; role: string }[]> => {
      const { data } = await supabase.from('users').select('email, role');
      return (data || []) as { email: string; role: string }[];
    },
    enabled: !!user,
  });
  const userRoleMap = useMemo(
    () => new Map((usersData as any[]).map((u: any) => [u.email, u.role])),
    [usersData]
  );
  const getMemberRole = (m: any): string => {
    if (!m) return 'member';
    return userRoleMap.get(m.user_email) || userRoleMap.get(m.email) || userRoleMap.get(m.created_by) || 'member';
  };

  // Active subscriptions per email — lights up a badge on each member card
  const { data: subsData = [] } = useQuery({
    queryKey: ['member-subscriptions'],
    queryFn: async () => {
      const { data } = await supabase.from('subscriptions').select('user_email, status, billing_cycle, amount, membership_tier').eq('status', 'active');
      return data || [];
    },
    enabled: !!user,
    staleTime: 60_000,
  });
  const subByEmail = useMemo(() => {
    const m = new Map<string, any>();
    (subsData as any[]).forEach((s: any) => {
      if (s.user_email) m.set(String(s.user_email).toLowerCase(), s);
    });
    return m;
  }, [subsData]);

  const { data: events = [] } = useQuery({
    queryKey: ['tonight-events'],
    queryFn: async () => { const { data, error } = await supabase.from('events').select('*').eq('is_tonight_list', true); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const tonightEvent = events[0] || null;

  // Tonight's check-ins — poll every 15s so the list stays live during events
  const { data: tonightCheckIns = [] } = useQuery({
    queryKey: ['tonight-check-ins', tonightEvent?.id],
    queryFn: async () => { if (!tonightEvent) return []; const { data, error } = await supabase.from('event_check_ins').select('*').eq('event_id', tonightEvent.id).is('checked_out_at', null); if (error) throw error; return data ?? []; },
    enabled: !!tonightEvent,
    refetchInterval: 15_000,
  });

  // Tonight's RSVPs (who bought tickets / RSVP'd)
  const { data: tonightRsvps = [] } = useQuery({
    queryKey: ['tonight-rsvps', tonightEvent?.id],
    queryFn: async () => { if (!tonightEvent) return []; const { data, error } = await supabase.from('rsvps').select('*').eq('event_id', tonightEvent.id); if (error) throw error; return data ?? []; },
    enabled: !!tonightEvent,
    refetchInterval: 30_000,
  });

  const checkedInEmails = useMemo(() =>
    new Set((tonightCheckIns as any[]).map((c: any) => (c.user_email || '').toLowerCase())),
    [tonightCheckIns]
  );
  const rsvpEmailMap = useMemo(() => {
    const m = new Map<string, any>();
    (tonightRsvps as any[]).forEach((r: any) => {
      if (r.user_email) m.set(r.user_email.toLowerCase(), r);
    });
    return m;
  }, [tonightRsvps]);

  const saveMutation = useMutation({
    mutationFn: async (formData: any) => {
      if (editingMember) {
        const { data, error } = await supabase.from('members').update(formData).eq('id', editingMember.id).select().single();
        if (error) throw error;
        return data;
      }
      const { data: created, error } = await supabase.from('members').insert(formData).select().single();
      if (error) throw error;
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      setShowForm(false);
      setEditingMember(null);
      setForm({ ...EMPTY_FORM });
      Alert.alert(editingMember ? 'Member updated!' : 'Member created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('members').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('Member deleted');
    },
  });

  const quickUpdateMutation = useMutation({
    mutationFn: async ({ id, data, member }: { id: string; data: any; member?: any }) => {
      if (data.role !== undefined) {
        // Use SECURITY DEFINER RPC — updates users.role AND auth metadata.
        // Direct update is silently blocked by RLS for non-admin sessions and
        // leaves auth.users metadata stale even when it succeeds.
        const email = member?.user_email || member?.email || member?.created_by;
        if (email) {
          const { error } = await supabase.rpc('admin_set_user_role', { p_email: email, p_role: data.role });
          if (error) throw error;
        }
      } else {
        const { error } = await supabase.from('members').update(data).eq('id', id);
        if (error) throw error;
      }
    },
    onSuccess: (_: any, vars: any) => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      queryClient.invalidateQueries({ queryKey: ['users-roles'] });
      const field = Object.keys(vars.data)[0];
      const label = field === 'role' ? 'Role' : field === 'membership_tier' ? 'Tier' : 'Member';
      Alert.alert(`${label} Updated`);
      setShowRolePicker(null);
      setShowTierPicker(null);
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const checkInMutation = useMutation({
    mutationFn: async (data: any) => { const { error } = await supabase.from('event_check_ins').insert(data); if (error) throw error; return data; },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['tonight-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      // Send check-in confirmation email (non-blocking).
      if (data?.user_email && tonightEvent?.id) {
        supabase.functions.invoke('send-email', {
          body: {
            type: 'check_in_confirmation',
            data: {
              recipient_email: data.user_email,
              user_name: data.user_name,
              event_title: tonightEvent.title,
              check_in_time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
              app_url: 'https://district216.com',
            },
          },
        }).catch((err: any) => console.warn('Check-in email failed:', err?.message));
      }
      // No alert — the green border is the visual confirmation
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  // Add a guest pass for a member at tonight's event.
  // Mirrors web addGuestMutation: increments counter, inserts guest_entries,
  // and writes to event_check_ins so it shows up in Analytics.
  const addGuestMutation = useMutation({
    mutationFn: async ({ member, guestName }: any) => {
      if (!tonightEvent?.id) throw new Error('No event tonight');
      if (!member?.id) throw new Error('Member required');
      const memberEmail = member.email || member.created_by;
      const memberName = member.name || member.full_name || memberEmail;

      const { error: rpcErr } = await supabase.rpc('increment_guests_used', { p_member_id: member.id });
      if (rpcErr) throw new Error(rpcErr.message);

      const { error: e1 } = await supabase.from('guest_entries').insert({
        event_id: tonightEvent.id,
        member_email: memberEmail,
        member_name: memberName,
        guest_name: guestName,
        check_in_time: new Date().toISOString(),
        status: 'checked_in',
      });
      if (e1) {
        await supabase.rpc('decrement_guests_used', { p_member_id: member.id });
        throw e1;
      }

      // Mirror to event_check_ins so analytics + counts pick it up.
      await supabase.from('event_check_ins').insert({
        event_id: tonightEvent.id,
        user_email: `guest+${memberEmail}+${Date.now()}@d216.local`,
        user_name: guestName,
        check_in_method: 'manual',
        check_in_time: new Date().toISOString(),
        notes: `Guest of ${memberName}`,
      });
      return { guestName, memberName };
    },
    onSuccess: ({ guestName, memberName }: any) => {
      queryClient.invalidateQueries({ queryKey: ['tonight-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('Guest Checked In', `${guestName} · guest of ${memberName}`);
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  // Add a comp at tonight's event sponsored by a member.
  const addCompMutation = useMutation({
    mutationFn: async ({ member, compName, reason }: any) => {
      if (!tonightEvent?.id) throw new Error('No event tonight');
      if (!member?.id) throw new Error('Member required');
      const memberEmail = member.email || member.created_by;
      const memberName = member.name || member.full_name || memberEmail;

      const { error: rpcErr } = await supabase.rpc('increment_comps_used', { p_member_id: member.id });
      if (rpcErr) throw new Error(rpcErr.message);

      const { error: compErr } = await supabase.from('comps').insert({
        event_id: tonightEvent.id,
        name: compName,
        email: null,
        role: reason || 'VIP',
        notes: `Comp of ${memberName} (${member.membership_tier || 'unknown'} member)`,
        status: 'checked_in',
        check_in_time: new Date().toISOString(),
        approved_by: memberEmail,
      });
      if (compErr) {
        await supabase.rpc('decrement_comps_used', { p_member_id: member.id });
        throw compErr;
      }

      // Mirror to event_check_ins for analytics.
      await supabase.from('event_check_ins').insert({
        event_id: tonightEvent.id,
        user_email: `comp+${memberEmail}+${Date.now()}@d216.local`,
        user_name: compName,
        check_in_time: new Date().toISOString(),
        check_in_method: 'manual',
        is_vip: true,
        notes: `Comp of ${memberName}`,
      });
      return { compName, memberName };
    },
    onSuccess: ({ compName, memberName }: any) => {
      queryClient.invalidateQueries({ queryKey: ['tonight-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('Comp Checked In', `${compName} · comp of ${memberName}`);
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const promptAddGuestOrComp = (member: any) => {
    if (!tonightEvent) {
      Alert.alert('No Event Tonight', 'There are no events scheduled for today.');
      return;
    }
    const guestsLeft = Math.max(0, (member.guests_remaining ?? 0) || 0);
    const compsLeft = Math.max(0, (member.comps_remaining ?? 0) || 0);
    const opts: any[] = [];
    if (guestsLeft > 0) {
      opts.push({
        text: `Add Guest (${guestsLeft} left)`,
        onPress: () => setPrompt({
          title: 'Add Guest',
          message: `${member.name || member.full_name} · ${guestsLeft} guest pass${guestsLeft !== 1 ? 'es' : ''} left.`,
          placeholder: 'Guest name',
          submitLabel: 'Add Guest',
          onSubmit: (guestName) => addGuestMutation.mutate({ member, guestName }),
        }),
      });
    }
    if (compsLeft > 0) {
      opts.push({
        text: `Add Comp (${compsLeft} left)`,
        onPress: () => setPrompt({
          title: 'Add Comp',
          message: `${member.name || member.full_name} · ${compsLeft} comp${compsLeft !== 1 ? 's' : ''} left this year.`,
          placeholder: 'Comp recipient name',
          submitLabel: 'Add Comp',
          onSubmit: (compName) => addCompMutation.mutate({ member, compName, reason: 'VIP' }),
        }),
      });
    }
    if (opts.length === 0) {
      Alert.alert('No Passes Available', `${member.name || 'This member'} has no guest or comp passes remaining.`);
      return;
    }
    opts.push({ text: 'Cancel', style: 'cancel' as const });
    Alert.alert('Add to Check-in', member.name || member.full_name || 'Member', opts);
  };

  // Undo a member check-in for tonight's event.
  const undoCheckInMutation = useMutation({
    mutationFn: async (member: any) => {
      const email = (member.email || member.created_by || '').toLowerCase();
      if (!tonightEvent?.id || !email) throw new Error('Missing event or email');
      const { error } = await supabase
        .from('event_check_ins')
        .delete()
        .eq('event_id', tonightEvent.id)
        .eq('user_email', email);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tonight-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
    },
    onError: (err: any) => Alert.alert('Undo Failed', err.message),
  });

  const syncWordPressMutation = useMutation({
    mutationFn: async () => { const { data, error } = await supabase.functions.invoke('sync-wordpress', { body: {} }); if (error) throw error; return data; },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      const msg = result?.data?.message || `Synced ${result?.data?.synced ?? '?'} members`;
      Alert.alert('WordPress Sync', msg);
    },
    onError: (error: any) => Alert.alert('WP Sync Failed', error.message || 'Unknown error'),
  });

  const syncCircleMutation = useMutation({
    mutationFn: async () => { const { data, error } = await supabase.functions.invoke('sync-circle', { body: {} }); if (error) throw error; return data; },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      const msg = result?.data?.message || `Synced ${result?.data?.synced ?? '?'} members`;
      Alert.alert('Circle.so Sync', msg);
    },
    onError: (error: any) => Alert.alert('Circle Sync Failed', error.message || 'Unknown error'),
  });

  const openEdit = (member: any) => {
    setEditingMember(member);
    setForm({
      name: member.name || member.full_name || '',
      email: member.email || member.created_by || '',
      phone: member.phone || '',
      membership_tier: member.membership_tier || '',
      role: member.role || 'member',
      notes: member.notes || '',
    });
    setShowForm(true);
  };

  const handleCheckIn = (member: any) => {
    if (!tonightEvent) {
      Alert.alert('No Event Tonight', 'There are no events scheduled for today.');
      return;
    }
    const email = (member.email || member.created_by || '').toLowerCase();
    if (checkedInEmails.has(email)) {
      Alert.alert('Already Checked In', `${member.name || 'This member'} is already checked in.`);
      return;
    }
    checkInMutation.mutate({
      event_id: tonightEvent.id,
      user_name: member.name || member.full_name || 'Member',
      user_email: email,
      check_in_time: new Date().toISOString(),
      check_in_method: 'manual',
    });
  };

  const handleAssignTask = (member: any) => {
    const mRole = getMemberRole(member);
    if (mRole !== 'volunteer' && mRole !== 'manager') {
      Alert.alert('Not a Volunteer', 'Change their role to volunteer first to assign tasks.');
      return;
    }
    navigation.navigate('StaffVolunteerManagement', { assignTo: member.name || member.full_name });
  };

  if (isLoading) return <LoadingScreen message="Loading Members..." />;

  const filteredMembers = members.filter((m: any) => {
    const matchesSearch = !searchQuery ||
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.created_by?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTier = filterTier === 'all' || m.membership_tier === filterTier;
    const email = (m.email || m.created_by || '').toLowerCase();
    const isCheckedIn = checkedInEmails.has(email);
    const hasTicket = rsvpEmailMap.has(email);
    const matchesCheckIn =
      filterCheckIn === 'all' ? true :
      filterCheckIn === 'checked_in' ? isCheckedIn :
      filterCheckIn === 'not_checked_in' ? !isCheckedIn :
      filterCheckIn === 'has_ticket' ? hasTicket : true;
    return matchesSearch && matchesTier && matchesCheckIn;
  });

  const tierCounts: Record<string, number> = {};
  members.forEach((m: any) => {
    const tier = m.membership_tier || 'none';
    tierCounts[tier] = (tierCounts[tier] || 0) + 1;
  });

  const updateField = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  const renderMemberCard = ({ item: member }: { item: any }) => {
    const isExpanded = expandedMember === member.id;
    const tierInfo = TIER_DISPLAY[member.membership_tier] || null;
    const memberRole = getMemberRole(member);
    const roleColor = ROLE_COLORS[memberRole] || COLORS.gray;
    const email = (member.email || member.created_by || '').toLowerCase();
    const sub = subByEmail.get(email);
    const isCheckedIn = checkedInEmails.has(email);
    const rsvp = rsvpEmailMap.get(email);
    const hasTicket = !!rsvp;
    const ticketSource = rsvp?.source || (rsvp?.check_in_code?.startsWith('EB-') ? 'eventbrite' : rsvp?.check_in_code?.startsWith('HX-') ? 'humanitix' : hasTicket ? 'app' : null);
    const srcColor = ticketSource === 'eventbrite' ? COLORS.orange : ticketSource === 'humanitix' ? '#00b0b9' : COLORS.success;

    return (
      <Card key={member.id} style={{
        marginBottom: SPACING.sm, padding: SPACING.md,
        borderWidth: isCheckedIn ? 2 : 1,
        borderColor: isCheckedIn ? COLORS.success : COLORS.cardBorder,
        backgroundColor: isCheckedIn ? COLORS.success + '08' : undefined,
      }}>
        {/* Checked-in banner */}
        {isCheckedIn && (
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 6,
            backgroundColor: COLORS.success + '18',
            borderRadius: RADIUS.sm, paddingHorizontal: 8, paddingVertical: 4,
            marginBottom: SPACING.sm,
          }}>
            <Icon name="checkmark-circle" size={14} color={COLORS.success} />
            <Text style={{ color: COLORS.success, fontSize: 11, fontWeight: '700' }}>CHECKED IN</Text>
          </View>
        )}
        {/* Ticket badge (not checked in yet but has RSVP/ticket) */}
        {!isCheckedIn && hasTicket && (
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 6,
            backgroundColor: srcColor + '18',
            borderRadius: RADIUS.sm, paddingHorizontal: 8, paddingVertical: 4,
            marginBottom: SPACING.sm,
          }}>
            <Icon name="ticket" size={13} color={srcColor} />
            <Text style={{ color: srcColor, fontSize: 11, fontWeight: '700' }}>
              {ticketSource === 'eventbrite' ? 'EVENTBRITE TICKET' : ticketSource === 'humanitix' ? 'HUMANITIX TICKET' : 'RSVP\'D'} · NOT YET IN
            </Text>
          </View>
        )}
        <TouchableOpacity
          onPress={() => navigation.navigate('MemberProfile', { member })}
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* Avatar circle */}
            <View style={{
              width: 40, height: 40, borderRadius: 20,
              backgroundColor: tierInfo?.color ? tierInfo.color + '30' : COLORS.primary + '30',
              borderWidth: 1.5, borderColor: tierInfo?.color || COLORS.primary,
              alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md,
            }}>
              <Text style={{ color: tierInfo?.color || COLORS.primary, fontWeight: '700', fontSize: 15 }}>
                {(member.name || member.full_name || '?')[0]?.toUpperCase()}
              </Text>
            </View>

            {/* Name + email — full available width, name allowed to wrap to 2 lines */}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 15 }} numberOfLines={2}>
                {member.name || member.full_name || 'Unnamed'}
              </Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 1 }} numberOfLines={1}>
                {member.email || member.created_by}
              </Text>
            </View>

            {/* Expand chevron only — actions move to row below */}
            <Icon name={isExpanded ? 'up' : 'down'} size={14} color={COLORS.textMuted} style={{ marginLeft: SPACING.sm }} />
          </View>

          {/* Action row: tier/sub/role badges + Check In + Plus + Undo */}
          <View style={{
            flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center',
            gap: SPACING.sm, marginTop: SPACING.sm,
          }}>
              {tierInfo && (
                <Badge color={tierInfo.color}>{tierInfo.label}</Badge>
              )}
              {sub && (
                <View style={{
                  backgroundColor: COLORS.success + '25',
                  borderWidth: 1, borderColor: COLORS.success + '70',
                  borderRadius: RADIUS.sm, paddingHorizontal: 6, paddingVertical: 2,
                  flexDirection: 'row', alignItems: 'center', gap: 3,
                }}>
                  <Icon name="checkmark-circle" size={10} color={COLORS.success} />
                  <Text style={{ color: COLORS.success, fontSize: 9, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                    {sub.billing_cycle === 'yearly' ? 'YEARLY' : 'SUB'}
                  </Text>
                </View>
              )}
              {memberRole && memberRole !== 'member' && (
                <Badge color={roleColor}>{memberRole}</Badge>
              )}
              <View style={{ flex: 1 }} />
              {!isCheckedIn && (
                <TouchableOpacity
                  onPress={() => handleCheckIn(member)}
                  activeOpacity={0.7}
                  style={{
                    backgroundColor: hasTicket ? COLORS.success : COLORS.primary,
                    borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 5,
                    flexDirection: 'row', alignItems: 'center', gap: 4,
                  }}
                >
                  <Icon name="person-add" size={12} color={COLORS.white} />
                  <Text style={{ color: COLORS.white, fontSize: 11, fontWeight: '700' }}>Check In</Text>
                </TouchableOpacity>
              )}
              {!isCheckedIn && (
                <TouchableOpacity
                  onPress={() => promptAddGuestOrComp(member)}
                  activeOpacity={0.7}
                  style={{
                    backgroundColor: COLORS.purple + '25',
                    borderWidth: 1, borderColor: COLORS.purple + '60',
                    borderRadius: RADIUS.sm, paddingHorizontal: 8, paddingVertical: 5,
                    flexDirection: 'row', alignItems: 'center', gap: 3,
                  }}
                >
                  <Icon name="add" size={14} color={COLORS.purple} />
                </TouchableOpacity>
              )}
              {isCheckedIn && (
                <TouchableOpacity
                  onPress={() => Alert.alert(
                    'Undo check-in',
                    `Mark ${member.name || member.full_name || 'this member'} as not signed in?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Undo', style: 'destructive', onPress: () => undoCheckInMutation.mutate(member) },
                    ]
                  )}
                  activeOpacity={0.7}
                  style={{
                    backgroundColor: COLORS.warning + '22',
                    borderWidth: 1, borderColor: COLORS.warning,
                    borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 5,
                    flexDirection: 'row', alignItems: 'center', gap: 4,
                  }}
                  disabled={undoCheckInMutation.isPending}
                >
                  <Icon name="close" size={12} color={COLORS.warning} />
                  <Text style={{ color: COLORS.warning, fontSize: 11, fontWeight: '700' }}>Undo</Text>
                </TouchableOpacity>
              )}
            </View>
        </TouchableOpacity>

        {/* Expanded quick actions */}
        {isExpanded && (
          <View style={{ marginTop: SPACING.md, paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.cardBorder }}>
            {/* Source badges + stats row */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.md }}>
              <View style={{ flexDirection: 'row', gap: SPACING.xs }}>
                {member.circle_so_id && <Badge color={COLORS.cyan}>Circle</Badge>}
                {member.wordpress_id && <Badge color={COLORS.blue}>WP</Badge>}
                {member.guests_remaining != null && (
                  <Text style={{ color: COLORS.textMuted, fontSize: 11, alignSelf: 'center' }}>
                    Guests: {member.guests_remaining}
                  </Text>
                )}
              </View>
              {member.last_sync_date && (
                <Text style={{ color: COLORS.textMuted, fontSize: 10, alignSelf: 'center' }}>
                  Synced {new Date(member.last_sync_date).toLocaleDateString()}
                </Text>
              )}
            </View>

            {/* Quick action row */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <QuickAction icon="person" color={COLORS.textSecondary} label="Profile"
                onPress={() => navigation.navigate('MemberProfile', { member })} />
              <QuickAction icon="users" color={COLORS.warning} label="Role"
                onPress={() => setShowRolePicker(member)} />
              <QuickAction
                icon={isCheckedIn ? 'close' : 'calendar'}
                color={isCheckedIn ? COLORS.warning : COLORS.success}
                label={isCheckedIn ? 'Undo In' : 'Check In'}
                onPress={() => {
                  if (isCheckedIn) {
                    Alert.alert(
                      'Undo check-in',
                      `Mark ${member.name || member.full_name || 'this member'} as not signed in?`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Undo', style: 'destructive', onPress: () => undoCheckInMutation.mutate(member) },
                      ]
                    );
                  } else {
                    handleCheckIn(member);
                  }
                }}
              />
              <QuickAction icon="checklist" color={COLORS.cyan} label="Task"
                onPress={() => handleAssignTask(member)} />
              <QuickAction icon="membership" color={COLORS.tierMarquee} label="Tier"
                onPress={() => setShowTierPicker(member)} />
              <QuickAction icon="edit" color={COLORS.secondary} label="Edit"
                onPress={() => openEdit(member)} />
              <QuickAction icon="delete" color={COLORS.error} label="Remove"
                onPress={() => Alert.alert('Delete Member', `Delete "${member.name || member.full_name}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(member.id) },
                ])} />
            </View>
          </View>
        )}
      </Card>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
      >
        <HeaderBack title="Member Management" onBack={() => navigation.goBack()} />

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
          <StatsCard title="Total" value={members.length} subtitle="members" color={COLORS.primary} />
          <StatsCard
            title="Checked In"
            value={tonightCheckIns.length}
            subtitle={tonightEvent ? 'tonight' : 'no event'}
            color={COLORS.success}
          />
          <StatsCard title="Tickets" value={tonightRsvps.length} subtitle="rsvp'd" color={COLORS.warning} />
        </View>

        {/* Action buttons */}
        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
          <Button title="+ Add" onPress={() => { setEditingMember(null); setForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ flex: 1 }} size="sm" />
          <Button title="WP Sync" variant="outline" onPress={() => syncWordPressMutation.mutate()} loading={syncWordPressMutation.isPending} style={{ flex: 1 }} size="sm" />
          <Button title="Circle" variant="outline" onPress={() => syncCircleMutation.mutate()} loading={syncCircleMutation.isPending} style={{ flex: 1 }} size="sm" />
        </View>

        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search name or email..." />

        {/* Check-in status filter (only show when there's a tonight event) */}
        {tonightEvent && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: SPACING.sm, marginBottom: SPACING.sm }}>
            {([
              { key: 'all', label: 'Everyone', color: COLORS.primary },
              { key: 'not_checked_in', label: '⏳ Not In Yet', color: COLORS.warning },
              { key: 'checked_in', label: '✓ Checked In', color: COLORS.success },
              { key: 'has_ticket', label: '🎟 Has Ticket', color: COLORS.orange },
            ] as const).map(f => (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilterCheckIn(prev => prev === f.key ? 'all' : f.key)}
                style={{
                  paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADIUS.full,
                  marginRight: SPACING.sm,
                  backgroundColor: filterCheckIn === f.key ? f.color : f.color + '18',
                  borderWidth: 1, borderColor: filterCheckIn === f.key ? f.color : 'transparent',
                }}
              >
                <Text style={{ color: filterCheckIn === f.key ? COLORS.white : f.color, fontSize: 12, fontWeight: '600' }}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Tier filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.lg }}>
          {TIERS.map((tier) => {
            const info = TIER_DISPLAY[tier];
            const isActive = filterTier === tier;
            const pillColor = info?.color || COLORS.primary;
            return (
              <TouchableOpacity key={tier} onPress={() => setFilterTier(tier)}
                style={{
                  paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
                  borderRadius: RADIUS.full, marginRight: SPACING.sm,
                  backgroundColor: isActive ? pillColor : pillColor + '20',
                  borderWidth: 1, borderColor: isActive ? pillColor : 'transparent',
                }}>
                <Text style={{ color: isActive ? COLORS.white : pillColor, fontSize: 13, fontWeight: isActive ? '600' : '400' }}>
                  {tier === 'all' ? `All (${members.length})` : `${info?.label || tier} (${tierCounts[tier] || 0})`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Member count */}
        <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600', marginBottom: SPACING.md }}>
          {filteredMembers.length} Members
          {tonightEvent && (
            <Text style={{ color: COLORS.textMuted, fontSize: 13, fontWeight: '400' }}>
              {' '}· Tonight: {tonightEvent.title}
            </Text>
          )}
        </Text>

        {/* Member list */}
        {filteredMembers.length === 0 ? (
          <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
            <Icon name="users" size={32} color={COLORS.textMuted} />
            <Text style={{ color: COLORS.textSecondary, marginTop: SPACING.md }}>No members found</Text>
          </Card>
        ) : (
          filteredMembers.slice(0, 100).map((member: any) => renderMemberCard({ item: member }))
        )}

        {filteredMembers.length > 100 && (
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.md }}>
            Showing first 100 of {filteredMembers.length} members
          </Text>
        )}
      </ScrollView>

      {/* Quick Role Picker Modal */}
      <Modal visible={!!showRolePicker} animationType="fade" transparent onRequestClose={() => setShowRolePicker(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: SPACING.xl }}
          activeOpacity={1} onPress={() => setShowRolePicker(null)}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.xs }}>
              Change Role
            </Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 13, marginBottom: SPACING.lg }}>
              {showRolePicker?.name || showRolePicker?.full_name}
            </Text>
            {ROLES.map((role) => {
              const currentRole = getMemberRole(showRolePicker);
              const isCurrentRole = currentRole === role;
              return (
                <TouchableOpacity key={role}
                  onPress={() => {
                    if (!isCurrentRole) quickUpdateMutation.mutate({ id: showRolePicker.id, data: { role }, member: showRolePicker });
                  }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                    paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg,
                    borderRadius: RADIUS.md, marginBottom: SPACING.xs,
                    backgroundColor: isCurrentRole ? ROLE_COLORS[role] + '25' : 'transparent',
                    borderWidth: 1, borderColor: isCurrentRole ? ROLE_COLORS[role] : COLORS.cardBorder,
                  }}>
                  <Text style={{ color: isCurrentRole ? ROLE_COLORS[role] : COLORS.white, fontSize: 15, fontWeight: '500', textTransform: 'capitalize' }}>
                    {role}
                  </Text>
                  {isCurrentRole && <Icon name="check" size={16} color={ROLE_COLORS[role]} />}
                </TouchableOpacity>
              );
            })}
          </Card>
        </TouchableOpacity>
      </Modal>

      {/* Quick Tier Picker Modal */}
      <Modal visible={!!showTierPicker} animationType="fade" transparent onRequestClose={() => setShowTierPicker(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: SPACING.xl }}
          activeOpacity={1} onPress={() => setShowTierPicker(null)}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.xs }}>
              Change Membership Tier
            </Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 13, marginBottom: SPACING.lg }}>
              {showTierPicker?.name || showTierPicker?.full_name}
            </Text>
            {[{ key: '', label: 'None', color: COLORS.gray }, ...Object.entries(TIER_DISPLAY).map(([key, v]) => ({ key, ...v }))].map((tier) => {
              const isCurrent = (showTierPicker?.membership_tier || '') === tier.key;
              return (
                <TouchableOpacity key={tier.key}
                  onPress={() => {
                    if (!isCurrent) quickUpdateMutation.mutate({ id: showTierPicker.id, data: { membership_tier: tier.key || null } });
                  }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                    paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg,
                    borderRadius: RADIUS.md, marginBottom: SPACING.xs,
                    backgroundColor: isCurrent ? tier.color + '25' : 'transparent',
                    borderWidth: 1, borderColor: isCurrent ? tier.color : COLORS.cardBorder,
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tier.color }} />
                    <Text style={{ color: isCurrent ? tier.color : COLORS.white, fontSize: 15, fontWeight: '500' }}>
                      {tier.label}
                    </Text>
                  </View>
                  {isCurrent && <Icon name="check" size={16} color={tier.color} />}
                </TouchableOpacity>
              );
            })}
          </Card>
        </TouchableOpacity>
      </Modal>

      {/* Add/Edit Member Modal */}
      <Modal visible={showForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingMember ? 'Edit Member' : 'Add Member'}
              </Text>

              <Input label="Full Name *" value={form.name} onChangeText={(v: string) => updateField('name', v)} />
              <Input label="Email *" value={form.email} onChangeText={(v: string) => updateField('email', v)} keyboardType="email-address" autoCapitalize="none" style={{ marginTop: SPACING.md }} />
              <Input label="Phone" value={form.phone} onChangeText={(v: string) => updateField('phone', v)} keyboardType="phone-pad" style={{ marginTop: SPACING.md }} />

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Membership Tier</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {[{ key: '', label: 'None', color: COLORS.gray }, ...Object.entries(TIER_DISPLAY).map(([k, v]) => ({ key: k, ...v }))].map((tier) => (
                  <TouchableOpacity key={tier.key} onPress={() => updateField('membership_tier', tier.key)}
                    style={{
                      paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, marginRight: SPACING.sm,
                      backgroundColor: form.membership_tier === tier.key ? tier.color : COLORS.cardBg,
                      borderWidth: 1, borderColor: form.membership_tier === tier.key ? tier.color : 'transparent',
                    }}>
                    <Text style={{ color: form.membership_tier === tier.key ? COLORS.white : tier.color }}>{tier.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Role</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {ROLES.map((role) => (
                  <TouchableOpacity key={role} onPress={() => updateField('role', role)}
                    style={{
                      paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, marginRight: SPACING.sm,
                      backgroundColor: form.role === role ? ROLE_COLORS[role] : COLORS.cardBg,
                      borderWidth: 1, borderColor: form.role === role ? ROLE_COLORS[role] : 'transparent',
                    }}>
                    <Text style={{ color: form.role === role ? COLORS.white : ROLE_COLORS[role], textTransform: 'capitalize' }}>{role}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Input label="Notes" value={form.notes} onChangeText={(v: string) => updateField('notes', v)} multiline style={{ marginTop: SPACING.md }} />

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingMember(null); }} style={{ flex: 1 }} />
                <Button
                  title={editingMember ? 'Update' : 'Create'}
                  onPress={() => {
                    if (!form.name) { Alert.alert('Error', 'Name is required'); return; }
                    const payload: any = {
                      name: form.name, full_name: form.name, phone: form.phone,
                      membership_tier: form.membership_tier || null, role: form.role, notes: form.notes,
                    };
                    if (!editingMember) {
                      payload.email = form.email;
                      payload.created_by = form.email;
                    }
                    saveMutation.mutate(payload);
                  }}
                  loading={saveMutation.isPending}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          </ScrollView>
        </KeyboardModalOverlay>
      </Modal>

      <PromptModal config={prompt} onClose={() => setPrompt(null)} />
    </View>
  );
}
