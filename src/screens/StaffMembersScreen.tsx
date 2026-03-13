import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, FlatList, TouchableOpacity, Alert, Modal, RefreshControl, Animated } from 'react-native';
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
    queryFn: () => base44.entities.Member.list('-created_date', 500),
    enabled: !!user,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['tonight-events'],
    queryFn: () => base44.entities.Event.list('-date', 5),
    enabled: !!user,
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const tonightEvent = events.find((e: any) => e.date?.startsWith(todayStr));

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      if (editingMember) return base44.entities.Member.update(editingMember.id, data);
      return base44.entities.Member.create(data);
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
    mutationFn: (id: string) => base44.entities.Member.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('Member deleted');
    },
  });

  const quickUpdateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => base44.entities.Member.update(id, data),
    onSuccess: (_: any, vars: any) => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      const field = Object.keys(vars.data)[0];
      const label = field === 'role' ? 'Role' : field === 'membership_tier' ? 'Tier' : 'Member';
      Alert.alert(`${label} Updated`);
      setShowRolePicker(null);
      setShowTierPicker(null);
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const checkInMutation = useMutation({
    mutationFn: (data: any) => base44.entities.EventCheckIn.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('Checked In', 'Member checked in to tonight\'s event');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const syncWordPressMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncWordPress', {}),
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      const msg = result?.data?.message || `Synced ${result?.data?.synced ?? '?'} members`;
      Alert.alert('WordPress Sync', msg);
    },
    onError: (error: any) => Alert.alert('WP Sync Failed', error.message || 'Unknown error'),
  });

  const syncCircleMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncCircleSo', {}),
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
    Alert.alert(
      'Check In',
      `Check in ${member.name || 'this member'} to "${tonightEvent.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Check In', onPress: () => checkInMutation.mutate({
            event_id: tonightEvent.id,
            member_id: member.id,
            member_name: member.name || member.full_name,
            member_email: member.email || member.created_by,
            check_in_time: new Date().toISOString(),
            method: 'manual',
          }),
        },
      ],
    );
  };

  const handleAssignTask = (member: any) => {
    if (member.role !== 'volunteer' && member.role !== 'manager') {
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
    return matchesSearch && matchesTier;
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
    const roleColor = ROLE_COLORS[member.role] || COLORS.gray;

    return (
      <Card key={member.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
        <TouchableOpacity
          onPress={() => setExpandedMember(isExpanded ? null : member.id)}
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

            {/* Name + email */}
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 15 }} numberOfLines={1}>
                {member.name || member.full_name || 'Unnamed'}
              </Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 1 }} numberOfLines={1}>
                {member.email || member.created_by}
              </Text>
            </View>

            {/* Tier badge + expand arrow */}
            <View style={{ alignItems: 'flex-end', flexDirection: 'row', gap: SPACING.sm }}>
              {tierInfo && (
                <Badge color={tierInfo.color}>{tierInfo.label}</Badge>
              )}
              {member.role && member.role !== 'member' && (
                <Badge color={roleColor}>{member.role}</Badge>
              )}
              <Icon name={isExpanded ? 'up' : 'down'} size={14} color={COLORS.textMuted} />
            </View>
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
              <QuickAction icon="users" color={COLORS.warning} label="Role"
                onPress={() => setShowRolePicker(member)} />
              <QuickAction icon="calendar" color={COLORS.success} label="Check In"
                onPress={() => handleCheckIn(member)} />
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
          <StatsCard title="Active" value={members.filter((m: any) => m.membership_tier).length} subtitle="subscribed" color={COLORS.success} />
          <StatsCard title="Volunteers" value={members.filter((m: any) => m.role === 'volunteer').length} subtitle="assigned" color={COLORS.tierTDH} />
        </View>

        {/* Action buttons */}
        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
          <Button title="+ Add" onPress={() => { setEditingMember(null); setForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ flex: 1 }} size="sm" />
          <Button title="WP Sync" variant="outline" onPress={() => syncWordPressMutation.mutate()} loading={syncWordPressMutation.isPending} style={{ flex: 1 }} size="sm" />
          <Button title="Circle" variant="outline" onPress={() => syncCircleMutation.mutate()} loading={syncCircleMutation.isPending} style={{ flex: 1 }} size="sm" />
        </View>

        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search name or email..." />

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
              const isCurrentRole = showRolePicker?.role === role;
              return (
                <TouchableOpacity key={role}
                  onPress={() => {
                    if (!isCurrentRole) quickUpdateMutation.mutate({ id: showRolePicker.id, data: { role } });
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
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false}>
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
        </View>
      </Modal>
    </View>
  );
}
