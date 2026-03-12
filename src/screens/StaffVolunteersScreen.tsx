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
import { HeaderBack, SearchBar, StatsCard } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const COMP_REASONS = ['VIP Guest', 'Media/Press', 'Sponsor', 'Artist/Performer', 'Staff Friend', 'Prize Winner', 'Other'];
const EMPTY_VOL = { name: '', email: '', phone: '', role: '' };
const EMPTY_COMP = { name: '', email: '', phone: '', reason: '' };

export default function StaffVolunteersScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showVolForm, setShowVolForm] = useState(false);
  const [showCompForm, setShowCompForm] = useState(false);
  const [editingVol, setEditingVol] = useState<any>(null);
  const [editingComp, setEditingComp] = useState<any>(null);
  const [volForm, setVolForm] = useState({ ...EMPTY_VOL });
  const [compForm, setCompForm] = useState({ ...EMPTY_COMP });

  useEffect(() => {
    if (route?.params?.openCreate) {
      setEditingVol(null); setVolForm({ ...EMPTY_VOL }); setShowVolForm(true);
      navigation.setParams({ openCreate: undefined });
    }
    if (route?.params?.openCreateComp) {
      setEditingComp(null); setCompForm({ ...EMPTY_COMP }); setShowCompForm(true);
      navigation.setParams({ openCreateComp: undefined });
    }
  }, [route?.params?.openCreate, route?.params?.openCreateComp]);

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

  const saveVolMutation = useMutation({
    mutationFn: (data: any) => {
      if (editingVol) return base44.entities.Volunteer.update(editingVol.id, data);
      return base44.entities.Volunteer.create({ ...data, event_id: tonightEvent.id, status: 'confirmed' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vol-volunteers'] });
      setShowVolForm(false); setEditingVol(null); setVolForm({ ...EMPTY_VOL });
      Alert.alert(editingVol ? 'Volunteer updated!' : 'Volunteer added!');
    },
  });

  const saveCompMutation = useMutation({
    mutationFn: (data: any) => {
      if (editingComp) return base44.entities.Comp.update(editingComp.id, data);
      return base44.entities.Comp.create({ ...data, event_id: tonightEvent.id, status: 'confirmed' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vol-comps'] });
      setShowCompForm(false); setEditingComp(null); setCompForm({ ...EMPTY_COMP });
      Alert.alert(editingComp ? 'Comp updated!' : 'Comp added!');
    },
  });

  const deleteVolMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Volunteer.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vol-volunteers'] }),
  });

  const deleteCompMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Comp.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vol-comps'] }),
  });

  const openEditVol = (v: any) => {
    setEditingVol(v);
    setVolForm({ name: v.name || '', email: v.email || '', phone: v.phone || '', role: v.role || '' });
    setShowVolForm(true);
  };

  const openEditComp = (c: any) => {
    setEditingComp(c);
    setCompForm({ name: c.name || '', email: c.email || '', phone: c.phone || '', reason: c.reason || '' });
    setShowCompForm(true);
  };

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Volunteers & Comps" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Button title="Go to Events" onPress={() => navigation.navigate('StaffEvents')} />
        </Card>
      </ScrollView>
    );
  }

  const filteredVols = volunteers.filter((v: any) =>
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
        <Button title="+ Volunteer" onPress={() => { setEditingVol(null); setVolForm({ ...EMPTY_VOL }); setShowVolForm(true); }} style={{ flex: 1 }} />
        <Button title="+ Comp" variant="outline" onPress={() => { setEditingComp(null); setCompForm({ ...EMPTY_COMP }); setShowCompForm(true); }} style={{ flex: 1 }} />
      </View>

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search..." />

      {/* Volunteers */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.sm }}>
        <Icon name="handshake" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>Volunteers ({filteredVols.length})</Text>
      </View>
      {filteredVols.map((v: any) => (
        <Card key={v.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
          <TouchableOpacity onPress={() => openEditVol(v)} activeOpacity={0.7}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontWeight: '600' }}>{v.name}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{v.email}</Text>
                {v.phone && <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{v.phone}</Text>}
                {v.role && <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Role: {v.role}</Text>}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs }}>
                <Badge color={v.status === 'checked_in' ? COLORS.success : COLORS.warning}>
                  {v.status === 'checked_in' ? 'In' : v.status}
                </Badge>
                <TouchableOpacity onPress={() => openEditVol(v)} style={{ padding: 4 }}>
                  <Icon name="edit" size={14} color={COLORS.secondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => Alert.alert('Remove', 'Remove volunteer?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: () => deleteVolMutation.mutate(v.id) },
                ])} style={{ padding: 4 }}>
                  <Icon name="delete" size={14} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Card>
      ))}

      {/* Comps */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.sm }}>
        <Icon name="gift" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>Comps ({filteredComps.length})</Text>
      </View>
      {filteredComps.map((c: any) => (
        <Card key={c.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
          <TouchableOpacity onPress={() => openEditComp(c)} activeOpacity={0.7}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontWeight: '600' }}>{c.name}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{c.email}</Text>
                {c.phone && <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{c.phone}</Text>}
                {c.reason && <Badge color={COLORS.purple} style={{ marginTop: 4 }}>{c.reason}</Badge>}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs }}>
                <Badge color={c.status === 'checked_in' ? COLORS.success : COLORS.warning}>
                  {c.status === 'checked_in' ? 'In' : c.status}
                </Badge>
                <TouchableOpacity onPress={() => openEditComp(c)} style={{ padding: 4 }}>
                  <Icon name="edit" size={14} color={COLORS.secondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => Alert.alert('Remove', 'Remove comp?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: () => deleteCompMutation.mutate(c.id) },
                ])} style={{ padding: 4 }}>
                  <Icon name="delete" size={14} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Card>
      ))}

      {/* Volunteer Modal */}
      <Modal visible={showVolForm} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
              {editingVol ? 'Edit Volunteer' : 'Add Volunteer'}
            </Text>
            <Input label="Name *" value={volForm.name} onChangeText={(v: string) => setVolForm((f) => ({ ...f, name: v }))} />
            <Input label="Email *" value={volForm.email} onChangeText={(v: string) => setVolForm((f) => ({ ...f, email: v }))} keyboardType="email-address" autoCapitalize="none" style={{ marginTop: SPACING.md }} />
            <Input label="Phone" value={volForm.phone} onChangeText={(v: string) => setVolForm((f) => ({ ...f, phone: v }))} keyboardType="phone-pad" style={{ marginTop: SPACING.md }} />
            <Input label="Role (optional)" value={volForm.role} onChangeText={(v: string) => setVolForm((f) => ({ ...f, role: v }))} style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => { setShowVolForm(false); setEditingVol(null); }} style={{ flex: 1 }} />
              <Button title={editingVol ? 'Update' : 'Add'} onPress={() => {
                if (!volForm.name || !volForm.email) { Alert.alert('Error', 'Name and email required'); return; }
                saveVolMutation.mutate(volForm);
              }} loading={saveVolMutation.isPending} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Comp Modal */}
      <Modal visible={showCompForm} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
              {editingComp ? 'Edit Comp' : 'Add Comp'}
            </Text>
            <Input label="Name *" value={compForm.name} onChangeText={(v: string) => setCompForm((f) => ({ ...f, name: v }))} />
            <Input label="Email *" value={compForm.email} onChangeText={(v: string) => setCompForm((f) => ({ ...f, email: v }))} keyboardType="email-address" autoCapitalize="none" style={{ marginTop: SPACING.md }} />
            <Input label="Phone" value={compForm.phone} onChangeText={(v: string) => setCompForm((f) => ({ ...f, phone: v }))} keyboardType="phone-pad" style={{ marginTop: SPACING.md }} />

            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Reason</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {COMP_REASONS.map((reason) => (
                <TouchableOpacity key={reason} onPress={() => setCompForm((f) => ({ ...f, reason }))}
                  style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: compForm.reason === reason ? COLORS.purple : COLORS.cardBg, marginRight: SPACING.sm }}>
                  <Text style={{ color: COLORS.white, fontSize: 13 }}>{reason}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => { setShowCompForm(false); setEditingComp(null); }} style={{ flex: 1 }} />
              <Button title={editingComp ? 'Update' : 'Add'} onPress={() => {
                if (!compForm.name || !compForm.email) { Alert.alert('Error', 'Name and email required'); return; }
                saveCompMutation.mutate(compForm);
              }} loading={saveCompMutation.isPending} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}
