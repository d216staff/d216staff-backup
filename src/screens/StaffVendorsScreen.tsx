import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { HeaderBack, SearchBar, StatsCard, LoadingScreen } from '../components/ui/Common';
import { KeyboardModalOverlay } from '../components/ui/KeyboardSheet';
import { Icon } from '../components/ui/Icon';
import { useTonightEvent } from '../hooks/useTonightEvent';

const VENDOR_STATUSES = ['pending', 'checked_in', 'setup_complete', 'checked_out'] as const;
const STATUS_COLORS: Record<string, string> = {
  pending: COLORS.warning, checked_in: COLORS.info, setup_complete: COLORS.success, checked_out: COLORS.textMuted,
};
const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending', checked_in: 'Checked In', setup_complete: 'Setup Done', checked_out: 'Checked Out',
};

const EMPTY_FORM = { vendor_name: '', contact_person: '', contact_email: '', contact_phone: '', category: '', setup_location: '', notes: '' };

export default function StaffVendorsScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingCheckIn, setEditingCheckIn] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  useEffect(() => {
    if (route?.params?.openCreate) {
      setEditingCheckIn(null);
      setForm({ ...EMPTY_FORM });
      setShowForm(true);
      navigation.setParams({ openCreate: undefined });
    }
  }, [route?.params?.openCreate]);

  const { data: tonightEvent } = useTonightEvent();

  const { data: vendorCheckIns = [] } = useQuery({
    queryKey: ['vendor-checkins', tonightEvent?.id],
    queryFn: async () => { const { data, error } = await supabase.from('vendor_check_ins').select('*').eq('event_id', tonightEvent.id); if (error) throw error; return data ?? []; },
    enabled: !!tonightEvent,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingCheckIn) {
        const { error } = await supabase.from('vendor_check_ins').update(data).eq('id', editingCheckIn.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('vendor_check_ins').insert({ ...data, event_id: tonightEvent.id, status: 'pending' });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-checkins'] });
      setShowForm(false);
      setEditingCheckIn(null);
      setForm({ ...EMPTY_FORM });
      Alert.alert(editingCheckIn ? 'Vendor updated!' : 'Vendor added!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const update: any = { status };
      if (status === 'checked_in') update.check_in_time = new Date().toISOString();
      if (status === 'checked_out') update.check_out_time = new Date().toISOString();
      const { error } = await supabase.from('vendor_check_ins').update(update).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-checkins'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('vendor_check_ins').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendor-checkins'] }),
  });

  const openEdit = (v: any) => {
    setEditingCheckIn(v);
    setForm({
      vendor_name: v.vendor_name || '',
      contact_person: v.contact_person || '',
      contact_email: v.contact_email || '',
      contact_phone: v.contact_phone || '',
      category: v.category || '',
      setup_location: v.setup_location || '',
      notes: v.notes || '',
    });
    setShowForm(true);
  };

  const getNextStatus = (current: string) => {
    const idx = VENDOR_STATUSES.indexOf(current as any);
    return idx < VENDOR_STATUSES.length - 1 ? VENDOR_STATUSES[idx + 1] : null;
  };

  const filteredVendorCheckIns = vendorCheckIns.filter((v: any) =>
    !searchQuery || v.vendor_name?.toLowerCase().includes(searchQuery.toLowerCase()) || v.contact_person?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const statusCounts: Record<string, number> = { pending: 0, checked_in: 0, setup_complete: 0, checked_out: 0 };
  vendorCheckIns.forEach((v: any) => { statusCounts[v.status] = (statusCounts[v.status] || 0) + 1; });

  const updateField = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Vendor Check-In" onBack={() => navigation.goBack()} />

      {!tonightEvent ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Button title="Go to Events" onPress={() => navigation.navigate('MainTabs', { screen: 'Events' })} />
        </Card>
      ) : (
        <>
          <Card variant="cyan" style={{ marginBottom: SPACING.lg }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }}>
              {tonightEvent.event_type === 'marquee' ? 'Marquee Event' : 'Regular Event'}
            </Text>
          </Card>

          <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg, flexWrap: 'wrap' }}>
            <StatsCard title="Total" value={vendorCheckIns.length} color={COLORS.cyan} />
            <StatsCard title="Pending" value={statusCounts.pending} color={COLORS.warning} />
            <StatsCard title="In" value={statusCounts.checked_in} color={COLORS.info} />
            <StatsCard title="Setup" value={statusCounts.setup_complete} color={COLORS.success} />
          </View>

          <Button title="+ Add Vendor" onPress={() => { setEditingCheckIn(null); setForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ marginBottom: SPACING.lg }} />
          <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search vendors..." />

          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginTop: SPACING.lg, marginBottom: SPACING.md }}>
            Vendors ({filteredVendorCheckIns.length})
          </Text>

          {filteredVendorCheckIns.map((v: any) => {
            const next = getNextStatus(v.status);
            return (
              <Card key={v.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                <TouchableOpacity onPress={() => openEdit(v)} activeOpacity={0.7}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 15 }}>{v.vendor_name}</Text>
                      {v.contact_person && <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{v.contact_person}</Text>}
                      {v.setup_location && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                          <Icon name="location" size={11} color={COLORS.textMuted} style={{ marginRight: 3 }} />
                          <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{v.setup_location}</Text>
                        </View>
                      )}
                      {v.category && <Badge color={COLORS.blue} style={{ marginTop: 4 }}>{v.category}</Badge>}
                    </View>
                    <Badge color={STATUS_COLORS[v.status] || COLORS.textMuted}>{STATUS_LABELS[v.status] || v.status}</Badge>
                  </View>
                </TouchableOpacity>

                {/* Status transition + actions */}
                <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm, flexWrap: 'wrap' }}>
                  {next && (
                    <Button
                      title={`→ ${STATUS_LABELS[next]}`}
                      size="sm"
                      onPress={() => statusMutation.mutate({ id: v.id, status: next })}
                    />
                  )}
                  <Button title="Edit" size="sm" variant="outline" onPress={() => openEdit(v)} />
                  <Button title="Delete" size="sm" variant="danger" onPress={() => Alert.alert('Delete', 'Remove this vendor?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(v.id) },
                  ])} />
                </View>
              </Card>
            );
          })}
        </>
      )}

      {/* Add/Edit Vendor Modal */}
      <Modal visible={showForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingCheckIn ? 'Edit Vendor' : 'Add Vendor to Event'}
              </Text>
              <Input label="Vendor Name *" value={form.vendor_name} onChangeText={(v: string) => updateField('vendor_name', v)} />
              <Input label="Contact Person" value={form.contact_person} onChangeText={(v: string) => updateField('contact_person', v)} style={{ marginTop: SPACING.md }} />
              <Input label="Contact Email" value={form.contact_email} onChangeText={(v: string) => updateField('contact_email', v)} keyboardType="email-address" autoCapitalize="none" style={{ marginTop: SPACING.md }} />
              <Input label="Contact Phone" value={form.contact_phone} onChangeText={(v: string) => updateField('contact_phone', v)} keyboardType="phone-pad" style={{ marginTop: SPACING.md }} />
              <Input label="Category" value={form.category} onChangeText={(v: string) => updateField('category', v)} style={{ marginTop: SPACING.md }} />
              <Input label="Setup Location" value={form.setup_location} onChangeText={(v: string) => updateField('setup_location', v)} style={{ marginTop: SPACING.md }} />
              <Input label="Notes" value={form.notes} onChangeText={(v: string) => updateField('notes', v)} multiline style={{ marginTop: SPACING.md }} />
              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingCheckIn(null); }} style={{ flex: 1 }} />
                <Button
                  title={editingCheckIn ? 'Update' : 'Add'}
                  onPress={() => {
                    if (!form.vendor_name) { Alert.alert('Error', 'Vendor name required'); return; }
                    saveMutation.mutate(form);
                  }}
                  loading={saveMutation.isPending}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          </ScrollView>
        </KeyboardModalOverlay>
      </Modal>
    </ScrollView>
  );
}
