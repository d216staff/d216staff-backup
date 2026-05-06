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
import { HeaderBack, SearchBar, StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const STATUSES = ['active', 'inactive', 'cancelled', 'past_due'];
const BILLING_CYCLES = ['monthly', 'yearly'];
const TIERS = ['online', 'tdh', 'marquee', 'business'];
const EMPTY_FORM = { user_email: '', membership_tier: '', status: 'active', billing_cycle: 'monthly', amount: '', start_date: '', end_date: '', auto_renew: true };

export default function AdminSubscriptionsScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingSub, setEditingSub] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const { data: subscriptions = [], isLoading } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () => { const { data, error } = await supabase.from('subscriptions').select('*').order('created_date', { ascending: false }).limit(200); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = { ...data };
      if (payload.amount) payload.amount = parseFloat(payload.amount);
      if (editingSub) {
        const { error } = await supabase.from('subscriptions').update(payload).eq('id', editingSub.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('subscriptions').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      setShowForm(false); setEditingSub(null); setForm({ ...EMPTY_FORM });
      Alert.alert(editingSub ? 'Subscription updated!' : 'Subscription created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('subscriptions').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      Alert.alert('Subscription deleted');
    },
  });

  const openEdit = (sub: any) => {
    setEditingSub(sub);
    setForm({
      user_email: sub.user_email || '',
      membership_tier: sub.membership_tier || '',
      status: sub.status || 'active',
      billing_cycle: sub.billing_cycle || 'monthly',
      amount: sub.amount ? String(sub.amount) : '',
      start_date: sub.start_date || '',
      end_date: sub.end_date || '',
      auto_renew: sub.auto_renew !== false,
    });
    setShowForm(true);
  };

  if (isLoading) return <LoadingScreen message="Loading Subscriptions..." />;

  const active = subscriptions.filter((s: any) => s.status === 'active');
  const inactive = subscriptions.filter((s: any) => s.status !== 'active');
  const filteredSubs = subscriptions.filter((s: any) =>
    !searchQuery || s.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) || s.membership_tier?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const updateField = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Subscriptions" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Total" value={subscriptions.length} color={COLORS.primary} />
        <StatsCard title="Active" value={active.length} color={COLORS.success} />
        <StatsCard title="Inactive" value={inactive.length} color={COLORS.textMuted} />
      </View>

      <Button title="+ Create Subscription" onPress={() => { setEditingSub(null); setForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ marginBottom: SPACING.lg }} />
      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search subscriptions..." />

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginTop: SPACING.lg, marginBottom: SPACING.md }}>
        Subscriptions ({filteredSubs.length})
      </Text>

      {filteredSubs.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Text style={{ color: COLORS.textSecondary }}>No subscriptions found</Text>
        </Card>
      ) : (
        filteredSubs.map((sub: any) => (
          <Card key={sub.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
            <TouchableOpacity onPress={() => openEdit(sub)} activeOpacity={0.7}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontWeight: '600' }}>{sub.user_email || 'Unknown'}</Text>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>{sub.membership_tier ? sub.membership_tier.toUpperCase() : 'No tier'}</Text>
                  {sub.amount && <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>${sub.amount}/{sub.billing_cycle || 'mo'}</Text>}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Badge color={sub.status === 'active' ? COLORS.success : sub.status === 'past_due' ? COLORS.warning : COLORS.textMuted}>
                    {sub.status}
                  </Badge>
                  <View style={{ flexDirection: 'row', gap: SPACING.xs }}>
                    <TouchableOpacity onPress={() => openEdit(sub)} style={{ padding: 2 }}>
                      <Icon name="edit" size={14} color={COLORS.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => Alert.alert('Delete', 'Delete this subscription?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(sub.id) },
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

      {/* Create / Edit Modal */}
      <Modal visible={showForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingSub ? 'Edit Subscription' : 'Create Subscription'}
              </Text>

              <Input label="User Email *" value={form.user_email} onChangeText={(v: string) => updateField('user_email', v)} keyboardType="email-address" autoCapitalize="none" />

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Membership Tier *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {TIERS.map((tier) => (
                  <TouchableOpacity key={tier} onPress={() => updateField('membership_tier', tier)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: form.membership_tier === tier ? COLORS.primary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'uppercase' }}>{tier}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Status</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {STATUSES.map((s) => (
                  <TouchableOpacity key={s} onPress={() => updateField('status', s)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: form.status === s ? (s === 'active' ? COLORS.success : COLORS.warning) : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{s.replace('_', ' ')}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Billing Cycle</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {BILLING_CYCLES.map((b) => (
                  <TouchableOpacity key={b} onPress={() => updateField('billing_cycle', b)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: form.billing_cycle === b ? COLORS.primary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{b}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Input label="Amount" value={form.amount} onChangeText={(v: string) => updateField('amount', v)} keyboardType="decimal-pad" style={{ marginTop: SPACING.md }} />
              <Input label="Start Date (YYYY-MM-DD)" value={form.start_date} onChangeText={(v: string) => updateField('start_date', v)} style={{ marginTop: SPACING.md }} />
              <Input label="End Date (YYYY-MM-DD)" value={form.end_date} onChangeText={(v: string) => updateField('end_date', v)} style={{ marginTop: SPACING.md }} />

              <TouchableOpacity onPress={() => updateField('auto_renew', !form.auto_renew)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.lg }}>
                <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: form.auto_renew ? COLORS.success : COLORS.textMuted, backgroundColor: form.auto_renew ? COLORS.success : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {form.auto_renew && <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 12 }}>✓</Text>}
                </View>
                <Text style={{ color: COLORS.white, fontSize: 14 }}>Auto-Renew</Text>
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingSub(null); }} style={{ flex: 1 }} />
                <Button title={editingSub ? 'Update' : 'Create'} onPress={() => {
                  if (!form.user_email) { Alert.alert('Error', 'User email required'); return; }
                  if (!form.membership_tier) { Alert.alert('Error', 'Membership tier required'); return; }
                  if (!form.amount) { Alert.alert('Error', 'Amount required'); return; }
                  saveMutation.mutate(form);
                }} loading={saveMutation.isPending} style={{ flex: 1 }} />
              </View>
            </Card>
          </ScrollView>
        </KeyboardModalOverlay>
      </Modal>
    </ScrollView>
  );
}
