import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal, Switch } from 'react-native';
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

const CATEGORIES = ['food', 'beverage', 'merchandise', 'service', 'wellness', 'art'] as const;
const CATEGORY_COLORS: Record<string, string> = {
  food: COLORS.orange, beverage: COLORS.blue, merchandise: COLORS.purple,
  service: COLORS.cyan, wellness: COLORS.green, art: COLORS.pink,
};

const EMPTY_FORM = {
  name: '', description: '', category: 'food', menu_url: '',
  contact_email: '', contact_phone: '', logo_url: '', banner_url: '',
  is_active: true, featured: false, tags: '',
};

export default function VendorManagementScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingVendor, setEditingVendor] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [filterCategory, setFilterCategory] = useState('all');

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => { const { data, error } = await supabase.from('vendors').select('*').order('name', { ascending: true }).limit(200); if (error) throw error; return data ?? []; },
    enabled: !!user,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = {
        ...data,
        tags: data.tags ? data.tags.split(',').map((t: string) => t.trim()).filter(Boolean) : [],
      };
      if (editingVendor) {
        const { error } = await supabase.from('vendors').update(payload).eq('id', editingVendor.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('vendors').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      setShowForm(false);
      setEditingVendor(null);
      setForm({ ...EMPTY_FORM });
      Alert.alert(editingVendor ? 'Vendor updated!' : 'Vendor created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('vendors').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      Alert.alert('Vendor deleted');
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: any) => { const { error } = await supabase.from('vendors').update({ is_active }).eq('id', id); if (error) throw error; },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendors'] }),
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ id, featured }: any) => { const { error } = await supabase.from('vendors').update({ featured }).eq('id', id); if (error) throw error; },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendors'] }),
  });

  const openEdit = (v: any) => {
    setEditingVendor(v);
    setForm({
      name: v.name || '',
      description: v.description || '',
      category: v.category || 'food',
      menu_url: v.menu_url || '',
      contact_email: v.contact_email || '',
      contact_phone: v.contact_phone || '',
      logo_url: v.logo_url || '',
      banner_url: v.banner_url || '',
      is_active: v.is_active !== false,
      featured: v.featured || false,
      tags: Array.isArray(v.tags) ? v.tags.join(', ') : '',
    });
    setShowForm(true);
  };

  const filtered = vendors.filter((v: any) => {
    if (filterCategory !== 'all' && v.category !== filterCategory) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return v.name?.toLowerCase().includes(q) || v.category?.toLowerCase().includes(q) || v.contact_email?.toLowerCase().includes(q);
  });

  const activeCount = vendors.filter((v: any) => v.is_active !== false).length;
  const featuredCount = vendors.filter((v: any) => v.featured).length;
  const updateField = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  if (isLoading) return <LoadingScreen />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Vendor Management" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg, flexWrap: 'wrap' }}>
        <StatsCard title="Total" value={vendors.length} color={COLORS.cyan} />
        <StatsCard title="Active" value={activeCount} color={COLORS.success} />
        <StatsCard title="Featured" value={featuredCount} color={COLORS.warning} />
      </View>

      <Button title="+ Add Vendor" onPress={() => { setEditingVendor(null); setForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ marginBottom: SPACING.lg }} />

      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search vendors..." />

      {/* Category filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: SPACING.md, marginBottom: SPACING.lg }}>
        <View style={{ flexDirection: 'row', gap: SPACING.xs }}>
          <TouchableOpacity
            onPress={() => setFilterCategory('all')}
            style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, borderRadius: RADIUS.full,
              backgroundColor: filterCategory === 'all' ? COLORS.primary : COLORS.cardBg }}
          >
            <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600' }}>All</Text>
          </TouchableOpacity>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setFilterCategory(cat)}
              style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, borderRadius: RADIUS.full,
                backgroundColor: filterCategory === cat ? (CATEGORY_COLORS[cat] || COLORS.primary) : COLORS.cardBg }}
            >
              <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' }}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>
        Vendors ({filtered.length})
      </Text>

      {filtered.map((v: any) => (
        <Card key={v.id} style={{ marginBottom: SPACING.md, padding: SPACING.md, opacity: v.is_active === false ? 0.5 : 1 }}>
          <TouchableOpacity onPress={() => openEdit(v)} activeOpacity={0.7}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs }}>
                  <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 16 }}>{v.name}</Text>
                  {v.featured && <Icon name="star" size={14} color={COLORS.warning} />}
                </View>
                {v.description && (
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }} numberOfLines={2}>{v.description}</Text>
                )}
                {v.contact_email && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    <Icon name="mail" size={11} color={COLORS.textMuted} style={{ marginRight: 3 }} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{v.contact_email}</Text>
                  </View>
                )}
                {v.contact_phone && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Icon name="call" size={11} color={COLORS.textMuted} style={{ marginRight: 3 }} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{v.contact_phone}</Text>
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.sm, flexWrap: 'wrap' }}>
                  <Badge color={CATEGORY_COLORS[v.category] || COLORS.cyan}>{v.category}</Badge>
                  {v.is_active === false && <Badge color={COLORS.error}>Inactive</Badge>}
                  {Array.isArray(v.tags) && v.tags.slice(0, 3).map((tag: string) => (
                    <Badge key={tag} color={COLORS.cardBg}>{tag}</Badge>
                  ))}
                </View>
              </View>
            </View>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm, flexWrap: 'wrap' }}>
            <Button title={v.featured ? '★ Featured' : '☆ Feature'} size="sm" variant={v.featured ? 'primary' : 'outline'}
              onPress={() => toggleFeaturedMutation.mutate({ id: v.id, featured: !v.featured })} />
            <Button title={v.is_active !== false ? 'Active' : 'Inactive'} size="sm" variant="outline"
              onPress={() => toggleActiveMutation.mutate({ id: v.id, is_active: v.is_active === false })} />
            <Button title="Edit" size="sm" variant="outline" onPress={() => openEdit(v)} />
            <Button title="Delete" size="sm" variant="danger" onPress={() => Alert.alert('Delete Vendor', `Remove "${v.name}"?`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(v.id) },
            ])} />
          </View>
        </Card>
      ))}

      {filtered.length === 0 && (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="cube" size={48} color={COLORS.textMuted} />
          <Text style={{ color: COLORS.textMuted, fontSize: 14, marginTop: SPACING.md }}>No vendors found</Text>
        </Card>
      )}

      {/* Add/Edit Vendor Modal */}
      <Modal visible={showForm} animationType="slide" transparent>
        <KeyboardModalOverlay style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingVendor ? 'Edit Vendor' : 'Add Vendor'}
              </Text>
              <Input label="Vendor Name *" value={form.name} onChangeText={(v: string) => updateField('name', v)} />
              <Input label="Description" value={form.description} onChangeText={(v: string) => updateField('description', v)} multiline style={{ marginTop: SPACING.md }} />

              {/* Category picker */}
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Category *</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs }}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity key={cat} onPress={() => updateField('category', cat)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, borderRadius: RADIUS.full,
                      backgroundColor: form.category === cat ? (CATEGORY_COLORS[cat] || COLORS.primary) : COLORS.cardBg,
                      borderWidth: 1, borderColor: form.category === cat ? 'transparent' : COLORS.cardBg }}>
                    <Text style={{ color: COLORS.white, fontSize: 12, textTransform: 'capitalize' }}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input label="Menu / Website URL *" value={form.menu_url} onChangeText={(v: string) => updateField('menu_url', v)} autoCapitalize="none" keyboardType="url" style={{ marginTop: SPACING.md }} />
              <Input label="Contact Email" value={form.contact_email} onChangeText={(v: string) => updateField('contact_email', v)} keyboardType="email-address" autoCapitalize="none" style={{ marginTop: SPACING.md }} />
              <Input label="Contact Phone" value={form.contact_phone} onChangeText={(v: string) => updateField('contact_phone', v)} keyboardType="phone-pad" style={{ marginTop: SPACING.md }} />
              <Input label="Logo URL" value={form.logo_url} onChangeText={(v: string) => updateField('logo_url', v)} autoCapitalize="none" style={{ marginTop: SPACING.md }} />
              <Input label="Banner URL" value={form.banner_url} onChangeText={(v: string) => updateField('banner_url', v)} autoCapitalize="none" style={{ marginTop: SPACING.md }} />
              <Input label="Tags (comma-separated)" value={form.tags} onChangeText={(v: string) => updateField('tags', v)} style={{ marginTop: SPACING.md }} />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.lg }}>
                <Text style={{ color: COLORS.white, fontSize: 14 }}>Active</Text>
                <Switch value={form.is_active} onValueChange={(v) => updateField('is_active', v)} trackColor={{ false: COLORS.cardBg, true: COLORS.success }} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.sm }}>
                <Text style={{ color: COLORS.white, fontSize: 14 }}>Featured</Text>
                <Switch value={form.featured} onValueChange={(v) => updateField('featured', v)} trackColor={{ false: COLORS.cardBg, true: COLORS.warning }} />
              </View>

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingVendor(null); }} style={{ flex: 1 }} />
                <Button
                  title={editingVendor ? 'Update' : 'Create'}
                  onPress={() => {
                    if (!form.name) { Alert.alert('Error', 'Vendor name is required'); return; }
                    if (!form.category) { Alert.alert('Error', 'Category is required'); return; }
                    if (!form.menu_url) { Alert.alert('Error', 'Menu/website URL is required'); return; }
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
