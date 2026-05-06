import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { KeyboardModalOverlay } from '../components/ui/KeyboardSheet';
import { HeaderBack, StatsCard, LoadingScreen, TabBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const ASSIGNMENT_STATUSES = ['assigned', 'confirmed', 'checked_in', 'no_show'];
const STATUS_COLORS: Record<string, string> = { assigned: COLORS.blue, confirmed: COLORS.success, checked_in: COLORS.primary, no_show: COLORS.error };

export default function StaffVolunteerManagementScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('roles');

  // Role state
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [roleForm, setRoleForm] = useState({ name: '', description: '', responsibilities: '' });

  // Shift state
  const [showShiftForm, setShowShiftForm] = useState(false);
  const [editingShift, setEditingShift] = useState<any>(null);
  const [shiftForm, setShiftForm] = useState({ name: '', date: '', start_time: '', end_time: '', role_id: '', max_volunteers: '', location: '', notes: '' });

  // Assignment state
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [editingAssign, setEditingAssign] = useState<any>(null);
  const [assignForm, setAssignForm] = useState({ shift_id: '', volunteer_id: '', status: 'assigned', notes: '' });

  // Messaging state
  const [showBulkMessage, setShowBulkMessage] = useState(false);
  const [messageForm, setMessageForm] = useState({ subject: '', body: '' });

  // Queries
  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['volunteer-roles'],
    queryFn: async () => { const { data, error } = await supabase.from('volunteer_roles').select('*'); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const { data: shifts = [], isLoading: shiftsLoading } = useQuery({
    queryKey: ['volunteer-shifts'],
    queryFn: async () => { const { data, error } = await supabase.from('volunteer_shifts').select('*').order('date', { ascending: false }); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const { data: assignments = [], isLoading: assignLoading } = useQuery({
    queryKey: ['volunteer-assignments'],
    queryFn: async () => { const { data, error } = await supabase.from('volunteer_assignments').select('*'); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const { data: allVolunteers = [] } = useQuery({
    queryKey: ['all-volunteers'],
    queryFn: async () => { const { data, error } = await supabase.from('volunteers').select('*').order('created_date', { ascending: false }).limit(500); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const uniqueVolunteers = allVolunteers.reduce((acc: any[], v: any) => {
    if (!acc.find((a: any) => a.email === v.email)) acc.push(v);
    return acc;
  }, []);

  // ---- ROLE mutations ----
  const saveRoleMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingRole) {
        const { error } = await supabase.from('volunteer_roles').update(data).eq('id', editingRole.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('volunteer_roles').insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-roles'] });
      setShowRoleForm(false); setEditingRole(null);
      setRoleForm({ name: '', description: '', responsibilities: '' });
      Alert.alert(editingRole ? 'Role updated' : 'Role created');
    },
    onError: (e: any) => Alert.alert('Error', e.message),
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('volunteer_roles').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['volunteer-roles'] }),
  });

  // ---- SHIFT mutations ----
  const saveShiftMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = { ...data };
      if (payload.max_volunteers) payload.max_volunteers = parseInt(payload.max_volunteers, 10);
      if (editingShift) {
        const { error } = await supabase.from('volunteer_shifts').update(payload).eq('id', editingShift.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('volunteer_shifts').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-shifts'] });
      setShowShiftForm(false); setEditingShift(null);
      setShiftForm({ name: '', date: '', start_time: '', end_time: '', role_id: '', max_volunteers: '', location: '', notes: '' });
      Alert.alert(editingShift ? 'Shift updated' : 'Shift created');
    },
    onError: (e: any) => Alert.alert('Error', e.message),
  });

  const deleteShiftMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('volunteer_shifts').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['volunteer-shifts'] }),
  });

  // ---- ASSIGNMENT mutations ----
  const saveAssignMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingAssign) {
        const { error } = await supabase.from('volunteer_assignments').update(data).eq('id', editingAssign.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('volunteer_assignments').insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-assignments'] });
      setShowAssignForm(false); setEditingAssign(null);
      setAssignForm({ shift_id: '', volunteer_id: '', status: 'assigned', notes: '' });
      Alert.alert(editingAssign ? 'Assignment updated' : 'Assignment created');
    },
    onError: (e: any) => Alert.alert('Error', e.message),
  });

  const deleteAssignMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('volunteer_assignments').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['volunteer-assignments'] }),
  });

  const sendBulkMessageMutation = useMutation({
    mutationFn: async (data: any) => { const { error } = await supabase.functions.invoke('send-bulk-volunteer-message', { body: data }); if (error) throw error; },
    onSuccess: () => { setShowBulkMessage(false); setMessageForm({ subject: '', body: '' }); Alert.alert('Messages sent!'); },
    onError: (e: any) => Alert.alert('Failed to send', e.message),
  });

  // ---- helpers ----
  const openEditRole = (r: any) => {
    setEditingRole(r);
    setRoleForm({ name: r.name || '', description: r.description || '', responsibilities: r.responsibilities || '' });
    setShowRoleForm(true);
  };

  const openEditShift = (s: any) => {
    setEditingShift(s);
    setShiftForm({
      name: s.name || '', date: s.date || '', start_time: s.start_time || '', end_time: s.end_time || '',
      role_id: s.role_id || '', max_volunteers: s.max_volunteers ? String(s.max_volunteers) : '', location: s.location || '', notes: s.notes || '',
    });
    setShowShiftForm(true);
  };

  const openEditAssign = (a: any) => {
    setEditingAssign(a);
    setAssignForm({ shift_id: a.shift_id || '', volunteer_id: a.volunteer_id || '', status: a.status || 'assigned', notes: a.notes || '' });
    setShowAssignForm(true);
  };

  const roleName = (id: string) => roles.find((r: any) => r.id === id)?.name || 'Unassigned';
  const volName = (id: string) => allVolunteers.find((v: any) => v.id === id)?.name || id;
  const shiftName = (id: string) => shifts.find((s: any) => s.id === id)?.name || id;

  if (rolesLoading || shiftsLoading) return <LoadingScreen message="Loading..." />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Volunteer Management" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Roles" value={roles.length} color={COLORS.purple} />
        <StatsCard title="Shifts" value={shifts.length} color={COLORS.blue} />
        <StatsCard title="Assigned" value={assignments.length} color={COLORS.primary} />
        <StatsCard title="Volunteers" value={uniqueVolunteers.length} color={COLORS.success} />
      </View>

      <TabBar
        tabs={[
          { key: 'roles', label: 'Roles' },
          { key: 'shifts', label: 'Shifts' },
          { key: 'assignments', label: 'Assign' },
          { key: 'volunteers', label: 'All Vols' },
          { key: 'messaging', label: 'Message' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* ===================== ROLES TAB ===================== */}
      {activeTab === 'roles' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Button title="+ Add Role" onPress={() => { setEditingRole(null); setRoleForm({ name: '', description: '', responsibilities: '' }); setShowRoleForm(true); }} style={{ marginBottom: SPACING.lg }} />

          {roles.length === 0 ? (
            <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
              <Icon name="happy" size={48} color={COLORS.textSecondary} />
              <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No roles defined yet</Text>
            </Card>
          ) : (
            roles.map((role: any) => {
              const shiftCount = shifts.filter((s: any) => s.role_id === role.id).length;
              return (
                <Card key={role.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                  <TouchableOpacity onPress={() => openEditRole(role)} activeOpacity={0.7}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: 'bold' }}>{role.name}</Text>
                        {role.description && <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 2 }}>{role.description}</Text>}
                        {role.responsibilities && <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 2 }}>Duties: {role.responsibilities}</Text>}
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                        <Badge color={COLORS.blue}>{shiftCount} shifts</Badge>
                        <TouchableOpacity onPress={() => Alert.alert('Delete Role', `Remove "${role.name}"?`, [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => deleteRoleMutation.mutate(role.id) },
                        ])}>
                          <Icon name="delete" size={16} color={COLORS.error} style={{ padding: 4 }} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </TouchableOpacity>
                </Card>
              );
            })
          )}
        </View>
      )}

      {/* ===================== SHIFTS TAB ===================== */}
      {activeTab === 'shifts' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Button title="+ Create Shift" onPress={() => {
            setEditingShift(null);
            setShiftForm({ name: '', date: '', start_time: '', end_time: '', role_id: '', max_volunteers: '', location: '', notes: '' });
            setShowShiftForm(true);
          }} style={{ marginBottom: SPACING.lg }} />

          {shifts.length === 0 ? (
            <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
              <Icon name="time" size={48} color={COLORS.textSecondary} />
              <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No shifts yet</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Create shifts and assign volunteers</Text>
            </Card>
          ) : (
            shifts.map((shift: any) => {
              const assigned = assignments.filter((a: any) => a.shift_id === shift.id).length;
              const max = shift.max_volunteers || '∞';
              return (
                <Card key={shift.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                  <TouchableOpacity onPress={() => openEditShift(shift)} activeOpacity={0.7}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>{shift.name}</Text>
                        {shift.date && <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>{shift.date}</Text>}
                        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.xs }}>
                          {shift.start_time && <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{shift.start_time} – {shift.end_time || '?'}</Text>}
                          {shift.location && <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>📍 {shift.location}</Text>}
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Badge color={COLORS.purple}>{roleName(shift.role_id)}</Badge>
                        <Text style={{ color: assigned >= (shift.max_volunteers || 999) ? COLORS.warning : COLORS.success, fontSize: 12, marginTop: 4 }}>
                          {assigned}/{max} filled
                        </Text>
                      </View>
                    </View>
                    {shift.notes && <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 4 }}>{shift.notes}</Text>}
                  </TouchableOpacity>
                  <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm }}>
                    <Button title="Edit" size="sm" variant="outline" onPress={() => openEditShift(shift)} />
                    <Button title="Delete" size="sm" variant="danger" onPress={() => Alert.alert('Delete Shift', `Delete "${shift.name}"?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => deleteShiftMutation.mutate(shift.id) },
                    ])} />
                  </View>
                </Card>
              );
            })
          )}
        </View>
      )}

      {/* ===================== ASSIGNMENTS TAB ===================== */}
      {activeTab === 'assignments' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Button title="+ Assign Volunteer" onPress={() => {
            setEditingAssign(null);
            setAssignForm({ shift_id: '', volunteer_id: '', status: 'assigned', notes: '' });
            setShowAssignForm(true);
          }} style={{ marginBottom: SPACING.lg }} />

          {assignments.length === 0 ? (
            <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
              <Icon name="people" size={48} color={COLORS.textSecondary} />
              <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No assignments</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Assign volunteers to shifts</Text>
            </Card>
          ) : (
            assignments.map((a: any) => {
              const sc = STATUS_COLORS[a.status] || COLORS.textMuted;
              return (
                <Card key={a.id} style={{ marginBottom: SPACING.md, padding: SPACING.md, borderLeftWidth: 3, borderLeftColor: sc }}>
                  <TouchableOpacity onPress={() => openEditAssign(a)} activeOpacity={0.7}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: COLORS.white, fontWeight: '600' }}>{volName(a.volunteer_id)}</Text>
                        <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Shift: {shiftName(a.shift_id)}</Text>
                      </View>
                      <Badge color={sc}>{a.status}</Badge>
                    </View>
                    {a.notes && <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 4 }}>{a.notes}</Text>}
                  </TouchableOpacity>
                  <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm }}>
                    <Button title="Edit" size="sm" variant="outline" onPress={() => openEditAssign(a)} />
                    <Button title="Delete" size="sm" variant="danger" onPress={() => Alert.alert('Remove Assignment', 'Remove this assignment?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => deleteAssignMutation.mutate(a.id) },
                    ])} />
                  </View>
                </Card>
              );
            })
          )}
        </View>
      )}

      {/* ===================== ALL VOLUNTEERS TAB ===================== */}
      {activeTab === 'volunteers' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>
            All Volunteers ({uniqueVolunteers.length})
          </Text>
          {uniqueVolunteers.map((v: any) => {
            const eventCount = allVolunteers.filter((av: any) => av.email === v.email).length;
            const assignCount = assignments.filter((a: any) => a.volunteer_id === v.id).length;
            return (
              <Card key={v.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ color: COLORS.white, fontWeight: '600' }}>{v.name}</Text>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{v.email}</Text>
                    {v.phone && <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{v.phone}</Text>}
                  </View>
                  <View style={{ flexDirection: 'row', gap: SPACING.xs }}>
                    <Badge color={COLORS.purple}>{eventCount} events</Badge>
                    {assignCount > 0 && <Badge color={COLORS.blue}>{assignCount} shifts</Badge>}
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {/* ===================== MESSAGING TAB ===================== */}
      {activeTab === 'messaging' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Card style={{ padding: SPACING.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
              <Icon name="mail" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>Bulk Volunteer Messaging</Text>
            </View>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.lg }}>
              Send a message to all {uniqueVolunteers.length} unique volunteers
            </Text>
            <Button title="Compose Message" onPress={() => setShowBulkMessage(true)} />
          </Card>
        </View>
      )}

      {/* ================ ROLE MODAL ================ */}
      <Modal visible={showRoleForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
              {editingRole ? 'Edit Role' : 'Add Role'}
            </Text>
            <Input label="Role Name *" value={roleForm.name} onChangeText={(v: string) => setRoleForm({ ...roleForm, name: v })} />
            <Input label="Description" value={roleForm.description} onChangeText={(v: string) => setRoleForm({ ...roleForm, description: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Responsibilities" value={roleForm.responsibilities} onChangeText={(v: string) => setRoleForm({ ...roleForm, responsibilities: v })} multiline style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => { setShowRoleForm(false); setEditingRole(null); }} style={{ flex: 1 }} />
              <Button title={editingRole ? 'Update' : 'Create'} onPress={() => {
                if (!roleForm.name) { Alert.alert('Error', 'Role name required'); return; }
                saveRoleMutation.mutate(roleForm);
              }} loading={saveRoleMutation.isPending} style={{ flex: 1 }} />
            </View>
          </Card>
        </KeyboardModalOverlay>
      </Modal>

      {/* ================ SHIFT MODAL ================ */}
      <Modal visible={showShiftForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingShift ? 'Edit Shift' : 'Create Shift'}
              </Text>
              <Input label="Shift Name *" value={shiftForm.name} onChangeText={(v: string) => setShiftForm({ ...shiftForm, name: v })} />
              <Input label="Date (YYYY-MM-DD)" value={shiftForm.date} onChangeText={(v: string) => setShiftForm({ ...shiftForm, date: v })} placeholder="2025-01-15" style={{ marginTop: SPACING.md }} />
              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.md }}>
                <Input label="Start Time" value={shiftForm.start_time} onChangeText={(v: string) => setShiftForm({ ...shiftForm, start_time: v })} placeholder="18:00" style={{ flex: 1 }} />
                <Input label="End Time" value={shiftForm.end_time} onChangeText={(v: string) => setShiftForm({ ...shiftForm, end_time: v })} placeholder="22:00" style={{ flex: 1 }} />
              </View>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Role</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {roles.map((r: any) => (
                  <TouchableOpacity key={r.id} onPress={() => setShiftForm({ ...shiftForm, role_id: r.id })}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: shiftForm.role_id === r.id ? COLORS.purple : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white }}>{r.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Input label="Max Volunteers" value={shiftForm.max_volunteers} onChangeText={(v: string) => setShiftForm({ ...shiftForm, max_volunteers: v })} keyboardType="number-pad" style={{ marginTop: SPACING.md }} />
              <Input label="Location" value={shiftForm.location} onChangeText={(v: string) => setShiftForm({ ...shiftForm, location: v })} style={{ marginTop: SPACING.md }} />
              <Input label="Notes" value={shiftForm.notes} onChangeText={(v: string) => setShiftForm({ ...shiftForm, notes: v })} multiline style={{ marginTop: SPACING.md }} />

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowShiftForm(false); setEditingShift(null); }} style={{ flex: 1 }} />
                <Button title={editingShift ? 'Update' : 'Create'} onPress={() => {
                  if (!shiftForm.name) { Alert.alert('Error', 'Shift name required'); return; }
                  saveShiftMutation.mutate(shiftForm);
                }} loading={saveShiftMutation.isPending} style={{ flex: 1 }} />
              </View>
            </Card>
          </ScrollView>
        </KeyboardModalOverlay>
      </Modal>

      {/* ================ ASSIGNMENT MODAL ================ */}
      <Modal visible={showAssignForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingAssign ? 'Edit Assignment' : 'Assign Volunteer'}
              </Text>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.xs }}>Shift *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
                {shifts.map((s: any) => (
                  <TouchableOpacity key={s.id} onPress={() => setAssignForm({ ...assignForm, shift_id: s.id })}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: assignForm.shift_id === s.id ? COLORS.blue : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, fontSize: 12 }}>{s.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.xs }}>Volunteer *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
                {uniqueVolunteers.slice(0, 20).map((v: any) => (
                  <TouchableOpacity key={v.id} onPress={() => setAssignForm({ ...assignForm, volunteer_id: v.id })}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: assignForm.volunteer_id === v.id ? COLORS.success : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, fontSize: 12 }}>{v.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.xs }}>Status</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
                {ASSIGNMENT_STATUSES.map((st) => (
                  <TouchableOpacity key={st} onPress={() => setAssignForm({ ...assignForm, status: st })}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: assignForm.status === st ? (STATUS_COLORS[st] || COLORS.primary) : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, fontSize: 12 }}>{st.replace('_', ' ')}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Input label="Notes" value={assignForm.notes} onChangeText={(v: string) => setAssignForm({ ...assignForm, notes: v })} multiline />

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowAssignForm(false); setEditingAssign(null); }} style={{ flex: 1 }} />
                <Button title={editingAssign ? 'Update' : 'Assign'} onPress={() => {
                  if (!assignForm.shift_id || !assignForm.volunteer_id) { Alert.alert('Error', 'Select a shift and volunteer'); return; }
                  saveAssignMutation.mutate(assignForm);
                }} loading={saveAssignMutation.isPending} style={{ flex: 1 }} />
              </View>
            </Card>
          </ScrollView>
        </KeyboardModalOverlay>
      </Modal>

      {/* ================ BULK MESSAGE MODAL ================ */}
      <Modal visible={showBulkMessage} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Send Bulk Message</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.md }}>
              This will send to {uniqueVolunteers.length} volunteers
            </Text>
            <Input label="Subject" value={messageForm.subject} onChangeText={(v: string) => setMessageForm({ ...messageForm, subject: v })} />
            <Input label="Message" value={messageForm.body} onChangeText={(v: string) => setMessageForm({ ...messageForm, body: v })} multiline style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowBulkMessage(false)} style={{ flex: 1 }} />
              <Button title="Send" onPress={() => {
                if (!messageForm.subject || !messageForm.body) { Alert.alert('Error', 'Subject and message required'); return; }
                sendBulkMessageMutation.mutate({
                  emails: uniqueVolunteers.map((v: any) => v.email),
                  subject: messageForm.subject,
                  body: messageForm.body,
                });
              }} loading={sendBulkMessageMutation.isPending} style={{ flex: 1 }} />
            </View>
          </Card>
        </KeyboardModalOverlay>
      </Modal>
    </ScrollView>
  );
}
