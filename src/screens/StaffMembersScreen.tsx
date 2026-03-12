import React, { useState, useEffect } from 'react';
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

const TIERS = ['all', 'INITIATE', 'ACOLYTE', 'ADEPT', 'ARCHON'];
const ROLES = ['member', 'volunteer', 'manager', 'admin'];
const EMPTY_FORM = { name: '', email: '', phone: '', membership_tier: '', role: 'member', notes: '' };

export default function StaffMembersScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTier, setFilterTier] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  useEffect(() => {
    if (route?.params?.openCreate) {
      setEditingMember(null);
      setForm({ ...EMPTY_FORM });
      setShowForm(true);
      navigation.setParams({ openCreate: undefined });
    }
  }, [route?.params?.openCreate]);

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['staff-members'],
    queryFn: () => base44.entities.Member.list('-created_date', 500),
    enabled: !!user,
  });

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

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => base44.entities.Member.update(id, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      Alert.alert('Role updated!');
    },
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
      name: member.name || '',
      email: member.created_by || member.email || '',
      phone: member.phone || '',
      membership_tier: member.membership_tier || '',
      role: member.role || 'member',
      notes: member.notes || '',
    });
    setShowForm(true);
  };

  if (isLoading) return <LoadingScreen message="Loading Members..." />;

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

  const updateField = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Member Management" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Total" value={members.length} subtitle="members" color={COLORS.primary} />
        <StatsCard title="Active" value={members.filter((m: any) => m.membership_tier).length} subtitle="subscribed" color={COLORS.success} />
      </View>

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button title="+ Add Member" onPress={() => { setEditingMember(null); setForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ flex: 1 }} />
        <Button title="Sync WP" variant="outline" onPress={() => syncWordPressMutation.mutate()} loading={syncWordPressMutation.isPending} style={{ flex: 1 }} />
        <Button title="Sync Circle" variant="outline" onPress={() => syncCircleMutation.mutate()} loading={syncCircleMutation.isPending} style={{ flex: 1 }} />
      </View>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search members..." />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: SPACING.md, marginBottom: SPACING.lg }}>
        {TIERS.map((tier) => (
          <TouchableOpacity key={tier} onPress={() => setFilterTier(tier)}
            style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: filterTier === tier ? COLORS.primary : COLORS.primary + '30', marginRight: SPACING.sm }}>
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: filterTier === tier ? '600' : '400', textTransform: 'capitalize' }}>
              {tier === 'all' ? `All (${members.length})` : `${tier} (${tierCounts[tier] || 0})`}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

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
            <TouchableOpacity onPress={() => openEdit(member)} activeOpacity={0.7}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 15 }}>
                    {member.name || 'Unnamed'}
                  </Text>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                    {member.created_by}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.xs, flexWrap: 'wrap' }}>
                    {member.membership_tier && <Badge color={COLORS.primary}>{member.membership_tier}</Badge>}
                    {member.role && member.role !== 'member' && (
                      <Badge color={member.role === 'admin' ? COLORS.warning : member.role === 'manager' ? COLORS.blue : COLORS.success}>
                        {member.role}
                      </Badge>
                    )}
                    {member.circle_member_id && <Badge color={COLORS.cyan}>Circle</Badge>}
                    {member.wordpress_user_id && <Badge color={COLORS.blue}>WP</Badge>}
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Guests: {member.guests_remaining || 0}</Text>
                  {member.events_attended != null && (
                    <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Events: {member.events_attended}</Text>
                  )}
                  <View style={{ flexDirection: 'row', gap: SPACING.xs }}>
                    <TouchableOpacity onPress={() => openEdit(member)} style={{ padding: 2 }}>
                      <Icon name="edit" size={14} color={COLORS.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => Alert.alert('Delete Member', `Delete "${member.name}"?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(member.id) },
                    ])} style={{ padding: 2 }}>
                      <Icon name="delete" size={14} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </Card>
        ))
      )}

      {filteredMembers.length > 50 && (
        <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.md }}>
          Showing first 50 of {filteredMembers.length} members
        </Text>
      )}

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
                {['', 'INITIATE', 'ACOLYTE', 'ADEPT', 'ARCHON'].map((tier) => (
                  <TouchableOpacity key={tier} onPress={() => updateField('membership_tier', tier)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: form.membership_tier === tier ? COLORS.primary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{tier || 'None'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Role</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {ROLES.map((role) => (
                  <TouchableOpacity key={role} onPress={() => updateField('role', role)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: form.role === role ? (role === 'admin' ? COLORS.warning : role === 'manager' ? COLORS.blue : COLORS.primary) : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{role}</Text>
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
                    const payload: any = { name: form.name, phone: form.phone, membership_tier: form.membership_tier, role: form.role, notes: form.notes };
                    if (!editingMember) payload.created_by = form.email;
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
    </ScrollView>
  );
}
