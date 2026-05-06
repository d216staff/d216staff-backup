import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal, Linking } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { KeyboardModalOverlay } from '../components/ui/KeyboardSheet';
import { HeaderBack, StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const TIER_COLORS: Record<string, string> = { online: COLORS.tierOnline, tdh: COLORS.tierTDH, marquee: COLORS.tierMarquee, business: COLORS.tierBusiness };
const EMPTY_FORM = { name: '', tier: '', monthly_price: '', yearly_price: '', guest_passes: '', features: '', is_active: true, is_popular: false };

const DEFAULT_PLANS = [
  { name: 'Online', tier: 'online', monthly_price: 10, yearly_price: 100, guest_passes: 0, features: 'Online access, Community forum', is_active: true },
  { name: 'TDH', tier: 'tdh', monthly_price: 25, yearly_price: 250, guest_passes: 2, features: 'All Online perks, 2 guest passes, Early access', is_active: true },
  { name: 'Marquee', tier: 'marquee', monthly_price: 50, yearly_price: 500, guest_passes: 6, features: 'All TDH perks, 6 guest passes, VIP events, Priority access', is_active: true, is_popular: true },
  { name: 'Business', tier: 'business', monthly_price: 100, yearly_price: 1000, guest_passes: 12, features: 'All Marquee perks, 12 guest passes, Private events, Concierge', is_active: true },
];

export default function AdminPlansScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: async () => { const { data, error } = await supabase.from('subscription_plans').select('*'); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = { ...data };
      if (payload.monthly_price) payload.monthly_price = parseFloat(payload.monthly_price);
      if (payload.yearly_price) payload.yearly_price = parseFloat(payload.yearly_price);
      if (payload.guest_passes) payload.guest_passes = parseInt(payload.guest_passes, 10);
      if (editingPlan) {
        const { error } = await supabase.from('subscription_plans').update(payload).eq('id', editingPlan.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('subscription_plans').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription-plans'] });
      setShowForm(false); setEditingPlan(null); setForm({ ...EMPTY_FORM });
      Alert.alert(editingPlan ? 'Plan updated!' : 'Plan created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('subscription_plans').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription-plans'] });
      Alert.alert('Plan deleted');
    },
  });

  const createDefaultsMutation = useMutation({
    mutationFn: async () => {
      for (const plan of DEFAULT_PLANS) {
        const { error } = await supabase.from('subscription_plans').insert(plan);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription-plans'] });
      Alert.alert('Default plans created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const openEdit = (plan: any) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name || '',
      tier: plan.tier || '',
      monthly_price: plan.monthly_price ? String(plan.monthly_price) : '',
      yearly_price: plan.yearly_price ? String(plan.yearly_price) : '',
      guest_passes: plan.guest_passes != null ? String(plan.guest_passes) : '',
      features: plan.features || '',
      is_active: plan.is_active !== false,
      is_popular: plan.is_popular || false,
    });
    setShowForm(true);
  };

  if (isLoading) return <LoadingScreen message="Loading Plans..." />;

  const updateField = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Subscription Plans" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Plans" value={plans.length} color={COLORS.primary} />
        <StatsCard title="Active" value={plans.filter((p: any) => p.is_active !== false).length} color={COLORS.success} />
      </View>

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button title="+ Create Plan" onPress={() => { setEditingPlan(null); setForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ flex: 1 }} />
        {plans.length === 0 && (
          <Button title="Create Defaults" variant="outline" onPress={() => createDefaultsMutation.mutate()} loading={createDefaultsMutation.isPending} style={{ flex: 1 }} />
        )}
      </View>

      {plans.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="card" size={48} color={COLORS.textSecondary} />
          <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No plans yet</Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Create plans or use defaults</Text>
        </Card>
      ) : (
        plans.map((plan: any) => {
          const color = TIER_COLORS[plan.tier] || COLORS.primary;
          return (
            <Card key={plan.id} style={{ marginBottom: SPACING.lg, padding: SPACING.lg, borderLeftWidth: 3, borderLeftColor: color, opacity: plan.is_active === false ? 0.5 : 1 }}>
              <TouchableOpacity onPress={() => openEdit(plan)} activeOpacity={0.7}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                    <Text style={{ color, fontSize: 22, fontWeight: 'bold' }}>{plan.name}</Text>
                    {plan.is_popular && <Badge color={COLORS.warning}>Popular</Badge>}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600' }}>${plan.monthly_price}/mo</Text>
                    {plan.yearly_price && <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>${plan.yearly_price}/yr</Text>}
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.sm }}>
                  {plan.tier && <Badge color={color}>{plan.tier}</Badge>}
                  <Badge color={COLORS.success}>{plan.guest_passes || 0} guest passes</Badge>
                  {plan.is_active === false && <Badge color={COLORS.textMuted}>Inactive</Badge>}
                </View>
                {plan.features && (
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: SPACING.xs }}>{plan.features}</Text>
                )}
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md }}>
                <Button title="Edit" size="sm" variant="outline" onPress={() => openEdit(plan)} />
                <Button title="Delete" size="sm" variant="danger" onPress={() => Alert.alert('Delete Plan', `Delete "${plan.name}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(plan.id) },
                ])} />
              </View>
            </Card>
          );
        })
      )}

      <Button
        title="Manage in WooCommerce"
        variant="outline"
        onPress={() => Linking.openURL('https://app.district216.com/wp-admin/edit.php?post_type=product')}
        style={{ marginTop: SPACING.md }}
      />

      {/* Create / Edit Modal */}
      <Modal visible={showForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingPlan ? 'Edit Plan' : 'Create Plan'}
              </Text>

              <Input label="Plan Name *" value={form.name} onChangeText={(v: string) => updateField('name', v)} />

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Tier</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {Object.keys(TIER_COLORS).map((tier) => (
                  <TouchableOpacity key={tier} onPress={() => updateField('tier', tier)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: form.tier === tier ? TIER_COLORS[tier] : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white }}>{tier}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.md }}>
                <Input label="Monthly Price" value={form.monthly_price} onChangeText={(v: string) => updateField('monthly_price', v)} keyboardType="decimal-pad" style={{ flex: 1 }} />
                <Input label="Yearly Price" value={form.yearly_price} onChangeText={(v: string) => updateField('yearly_price', v)} keyboardType="decimal-pad" style={{ flex: 1 }} />
              </View>

              <Input label="Guest Passes" value={form.guest_passes} onChangeText={(v: string) => updateField('guest_passes', v)} keyboardType="number-pad" style={{ marginTop: SPACING.md }} />
              <Input label="Features (comma-separated)" value={form.features} onChangeText={(v: string) => updateField('features', v)} multiline style={{ marginTop: SPACING.md }} />

              <View style={{ flexDirection: 'row', gap: SPACING.lg, marginTop: SPACING.lg }}>
                <TouchableOpacity onPress={() => updateField('is_active', !form.is_active)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: form.is_active ? COLORS.success : COLORS.textMuted, backgroundColor: form.is_active ? COLORS.success : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {form.is_active && <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 12 }}>✓</Text>}
                  </View>
                  <Text style={{ color: COLORS.white, fontSize: 13 }}>Active</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => updateField('is_popular', !form.is_popular)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: form.is_popular ? COLORS.warning : COLORS.textMuted, backgroundColor: form.is_popular ? COLORS.warning : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {form.is_popular && <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 12 }}>✓</Text>}
                  </View>
                  <Text style={{ color: COLORS.white, fontSize: 13 }}>Popular</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingPlan(null); }} style={{ flex: 1 }} />
                <Button title={editingPlan ? 'Update' : 'Create'} onPress={() => {
                  if (!form.name) { Alert.alert('Error', 'Plan name required'); return; }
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
