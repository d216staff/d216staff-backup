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
import { HeaderBack, SearchBar, StatsCard, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function StaffVendorsScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [vendorForm, setVendorForm] = useState({ name: '', contact_person: '', contact_email: '', category: '', setup_location: '' });

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    enabled: !!user,
  });

  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => base44.entities.Vendor.list(),
    enabled: !!user,
  });

  const { data: vendorCheckIns = [] } = useQuery({
    queryKey: ['vendor-checkins', tonightEvent?.id],
    queryFn: () => base44.entities.VendorCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const createVendorCheckInMutation = useMutation({
    mutationFn: (data: any) => base44.entities.VendorCheckIn.create({
      ...data,
      event_id: tonightEvent.id,
      status: 'pending',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-checkins'] });
      setShowAddVendor(false);
      setVendorForm({ name: '', contact_person: '', contact_email: '', category: '', setup_location: '' });
      Alert.alert('Vendor added to event!');
    },
  });

  const checkInVendorMutation = useMutation({
    mutationFn: ({ id }: any) => base44.entities.VendorCheckIn.update(id, {
      status: 'checked_in',
      check_in_time: new Date().toISOString(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-checkins'] });
      Alert.alert('Vendor checked in!');
    },
  });

  const filteredVendorCheckIns = vendorCheckIns.filter((v: any) =>
    !searchQuery ||
    v.vendor_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.contact_person?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const checkedIn = vendorCheckIns.filter((v: any) => v.status === 'checked_in' || v.status === 'setup_complete').length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Vendor Check-In" onBack={() => navigation.goBack()} />

      {!tonightEvent ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning || '#FFA500'} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Button title="Go to Events" onPress={() => navigation.navigate('StaffEvents')} />
        </Card>
      ) : (
        <>
          <Card variant="cyan" style={{ marginBottom: SPACING.lg }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }}>
              {tonightEvent.event_type === 'marquee' ? 'Marquee Event' : 'Regular Event'}
            </Text>
          </Card>

          <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
            <StatsCard title="Vendors" value={vendorCheckIns.length} color={COLORS.cyan} />
            <StatsCard title="Checked In" value={checkedIn} color={COLORS.success} />
            <StatsCard title="Pending" value={vendorCheckIns.length - checkedIn} color={COLORS.warning} />
          </View>

          <Button title="+ Add Vendor" onPress={() => setShowAddVendor(true)} style={{ marginBottom: SPACING.lg }} />
          <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search vendors..." />

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.md }}>
            <Icon name="cube" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
              Vendors ({filteredVendorCheckIns.length})
            </Text>
          </View>

          {filteredVendorCheckIns.map((v: any) => (
            <Card key={v.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 15 }}>{v.vendor_name}</Text>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{v.contact_person}</Text>
                  {v.setup_location && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Icon name="location" size={11} color={COLORS.textMuted} style={{ marginRight: 3 }} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{v.setup_location}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                  {v.status === 'checked_in' || v.status === 'setup_complete' ? (
                    <Badge color={COLORS.success}>{v.status === 'setup_complete' ? 'Setup Done' : 'In'}</Badge>
                  ) : (
                    <Button title="Check In" size="sm" onPress={() => checkInVendorMutation.mutate({ id: v.id })} />
                  )}
                </View>
              </View>
            </Card>
          ))}
        </>
      )}

      {/* Add Vendor Modal */}
      <Modal visible={showAddVendor} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Add Vendor to Event</Text>
            <Input label="Vendor Name" value={vendorForm.name} onChangeText={(v: string) => setVendorForm({ ...vendorForm, name: v })} />
            <Input label="Contact Person" value={vendorForm.contact_person} onChangeText={(v: string) => setVendorForm({ ...vendorForm, contact_person: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Contact Email" value={vendorForm.contact_email} onChangeText={(v: string) => setVendorForm({ ...vendorForm, contact_email: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Category" value={vendorForm.category} onChangeText={(v: string) => setVendorForm({ ...vendorForm, category: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Setup Location" value={vendorForm.setup_location} onChangeText={(v: string) => setVendorForm({ ...vendorForm, setup_location: v })} style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowAddVendor(false)} style={{ flex: 1 }} />
              <Button
                title="Add"
                onPress={() => {
                  if (!vendorForm.name) { Alert.alert('Error', 'Vendor name required'); return; }
                  createVendorCheckInMutation.mutate({
                    vendor_name: vendorForm.name,
                    contact_person: vendorForm.contact_person,
                    contact_email: vendorForm.contact_email,
                    setup_location: vendorForm.setup_location,
                  });
                }}
                loading={createVendorCheckInMutation.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}
