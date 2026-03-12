import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { HeaderBack, SearchBar, StatsCard } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function StaffVolunteersScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddVolunteer, setShowAddVolunteer] = useState(false);
  const [showAddComp, setShowAddComp] = useState(false);
  const [volunteerForm, setVolunteerForm] = useState({ name: '', email: '', role: '' });
  const [compForm, setCompForm] = useState({ name: '', email: '', reason: '' });

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    enabled: !!user,
  });

  const { data: volunteers = [] } = useQuery({
    queryKey: ['vol-volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: comps = [] } = useQuery({
    queryKey: ['vol-comps', tonightEvent?.id],
    queryFn: () => base44.entities.Comp.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const addVolunteerMutation = useMutation({
    mutationFn: (data: any) => base44.entities.Volunteer.create({
      ...data,
      event_id: tonightEvent.id,
      status: 'confirmed',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vol-volunteers'] });
      setShowAddVolunteer(false);
      setVolunteerForm({ name: '', email: '', role: '' });
      Alert.alert('Volunteer added!');
    },
  });

  const addCompMutation = useMutation({
    mutationFn: (data: any) => base44.entities.Comp.create({
      ...data,
      event_id: tonightEvent.id,
      status: 'confirmed',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vol-comps'] });
      setShowAddComp(false);
      setCompForm({ name: '', email: '', reason: '' });
      Alert.alert('Comp added!');
    },
  });

  const deleteVolunteerMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Volunteer.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vol-volunteers'] }),
  });

  const deleteCompMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Comp.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vol-comps'] }),
  });

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Volunteers & Comps" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning || '#FFA500'} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Button title="Go to Events" onPress={() => navigation.navigate('StaffEvents')} />
        </Card>
      </ScrollView>
    );
  }

  const filteredVolunteers = volunteers.filter((v: any) =>
    !searchQuery || v.name?.toLowerCase().includes(searchQuery.toLowerCase()) || v.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredComps = comps.filter((c: any) =>
    !searchQuery || c.name?.toLowerCase().includes(searchQuery.toLowerCase()) || c.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Volunteers & Comps" onBack={() => navigation.goBack()} />

      <Card variant="purple" style={{ marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }}>
          {format(new Date(tonightEvent.date), "MMM d, yyyy 'at' h:mm a")}
        </Text>
      </Card>

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Volunteers" value={volunteers.length} color={COLORS.purple} />
        <StatsCard title="Comps" value={comps.length} color={COLORS.warning} />
        <StatsCard title="Checked In" value={volunteers.filter((v: any) => v.status === 'checked_in').length + comps.filter((c: any) => c.status === 'checked_in').length} color={COLORS.success} />
      </View>

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button title="+ Volunteer" onPress={() => setShowAddVolunteer(true)} style={{ flex: 1 }} />
        <Button title="+ Comp" variant="outline" onPress={() => setShowAddComp(true)} style={{ flex: 1 }} />
      </View>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search..." />

      {/* Volunteers */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.sm }}>
        <Icon name="handshake" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
          Volunteers ({filteredVolunteers.length})
        </Text>
      </View>
      {filteredVolunteers.map((v: any) => (
        <Card key={v.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600' }}>{v.name}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{v.email}</Text>
              {v.role && <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{v.role}</Text>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs }}>
              <Badge color={v.status === 'checked_in' ? COLORS.success : COLORS.warning}>
                {v.status === 'checked_in' ? 'In' : v.status}
              </Badge>
              <TouchableOpacity onPress={() => Alert.alert('Remove', 'Remove volunteer?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => deleteVolunteerMutation.mutate(v.id) },
              ])}>
                <Text style={{ color: COLORS.error, fontSize: 16, padding: 4 }}><Icon name="delete" size={16} color={COLORS.error} /></Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>
      ))}

      {/* Comps */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.sm }}>
        <Icon name="gift" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
          Comps ({filteredComps.length})
        </Text>
      </View>
      {filteredComps.map((c: any) => (
        <Card key={c.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600' }}>{c.name}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{c.email}</Text>
              {c.reason && <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{c.reason}</Text>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs }}>
              <Badge color={c.status === 'checked_in' ? COLORS.success : COLORS.warning}>
                {c.status === 'checked_in' ? 'In' : c.status}
              </Badge>
              <TouchableOpacity onPress={() => Alert.alert('Remove', 'Remove comp?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => deleteCompMutation.mutate(c.id) },
              ])}>
                <Text style={{ color: COLORS.error, fontSize: 16, padding: 4 }}><Icon name="delete" size={16} color={COLORS.error} /></Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>
      ))}

      {/* Add Volunteer Modal */}
      <Modal visible={showAddVolunteer} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Add Volunteer</Text>
            <Input label="Name" value={volunteerForm.name} onChangeText={(v: string) => setVolunteerForm({ ...volunteerForm, name: v })} />
            <Input label="Email" value={volunteerForm.email} onChangeText={(v: string) => setVolunteerForm({ ...volunteerForm, email: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Role (optional)" value={volunteerForm.role} onChangeText={(v: string) => setVolunteerForm({ ...volunteerForm, role: v })} style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowAddVolunteer(false)} style={{ flex: 1 }} />
              <Button
                title="Add"
                onPress={() => {
                  if (!volunteerForm.name || !volunteerForm.email) { Alert.alert('Error', 'Name and email required'); return; }
                  addVolunteerMutation.mutate(volunteerForm);
                }}
                loading={addVolunteerMutation.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Add Comp Modal */}
      <Modal visible={showAddComp} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Add Comp</Text>
            <Input label="Name" value={compForm.name} onChangeText={(v: string) => setCompForm({ ...compForm, name: v })} />
            <Input label="Email" value={compForm.email} onChangeText={(v: string) => setCompForm({ ...compForm, email: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Reason (optional)" value={compForm.reason} onChangeText={(v: string) => setCompForm({ ...compForm, reason: v })} style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowAddComp(false)} style={{ flex: 1 }} />
              <Button
                title="Add"
                onPress={() => {
                  if (!compForm.name || !compForm.email) { Alert.alert('Error', 'Name and email required'); return; }
                  addCompMutation.mutate(compForm);
                }}
                loading={addCompMutation.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}
