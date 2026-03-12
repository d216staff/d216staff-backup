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
import { HeaderBack, SearchBar, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function StaffVenuesScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddVenue, setShowAddVenue] = useState(false);
  const [venueForm, setVenueForm] = useState({ name: '', address: '', capacity: '', description: '', contact_info: '' });

  const { data: venues = [], isLoading } = useQuery({
    queryKey: ['venues'],
    queryFn: () => base44.entities.Venue.list(),
    enabled: !!user,
  });

  const createVenueMutation = useMutation({
    mutationFn: (data: any) => base44.entities.Venue.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      setShowAddVenue(false);
      setVenueForm({ name: '', address: '', capacity: '', description: '', contact_info: '' });
      Alert.alert('Venue created!');
    },
  });

  const deleteVenueMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Venue.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['venues'] }),
  });

  if (isLoading) return <LoadingScreen message="Loading Venues..." />;

  const filteredVenues = venues.filter((v: any) =>
    !searchQuery || v.name?.toLowerCase().includes(searchQuery.toLowerCase()) || v.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Venue Management" onBack={() => navigation.goBack()} />

      <Button title="+ Add Venue" onPress={() => setShowAddVenue(true)} style={{ marginBottom: SPACING.lg }} />
      <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search venues..." />

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.md }}>
        <Icon name="location" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
          Venues ({filteredVenues.length})
        </Text>
      </View>

      {filteredVenues.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="location" size={48} color={COLORS.textSecondary} />
          <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No venues yet</Text>
        </Card>
      ) : (
        filteredVenues.map((venue: any) => (
          <Card key={venue.id} style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{venue.name}</Text>
                {venue.address && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs }}>
                    <Icon name="location" size={13} color={COLORS.textSecondary} style={{ marginRight: 3 }} />
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>{venue.address}</Text>
                  </View>
                )}
                {venue.capacity && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Icon name="people" size={12} color={COLORS.textMuted} style={{ marginRight: 3 }} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Capacity: {venue.capacity}</Text>
                  </View>
                )}
                {venue.description && (
                  <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: SPACING.sm }}>{venue.description}</Text>
                )}
                {venue.contact_info && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Icon name="phone" size={12} color={COLORS.textMuted} style={{ marginRight: 3 }} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{venue.contact_info}</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity onPress={() => Alert.alert('Delete Venue', `Delete "${venue.name}"?`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteVenueMutation.mutate(venue.id) },
              ])}>
                <Icon name="delete" size={16} color={COLORS.error} style={{ padding: 4 }} />
              </TouchableOpacity>
            </View>
          </Card>
        ))
      )}

      {/* Add Venue Modal */}
      <Modal visible={showAddVenue} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Add Venue</Text>
            <Input label="Name" value={venueForm.name} onChangeText={(v: string) => setVenueForm({ ...venueForm, name: v })} />
            <Input label="Address" value={venueForm.address} onChangeText={(v: string) => setVenueForm({ ...venueForm, address: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Capacity" value={venueForm.capacity} onChangeText={(v: string) => setVenueForm({ ...venueForm, capacity: v })} keyboardType="number-pad" style={{ marginTop: SPACING.md }} />
            <Input label="Description" value={venueForm.description} onChangeText={(v: string) => setVenueForm({ ...venueForm, description: v })} multiline style={{ marginTop: SPACING.md }} />
            <Input label="Contact Info" value={venueForm.contact_info} onChangeText={(v: string) => setVenueForm({ ...venueForm, contact_info: v })} style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowAddVenue(false)} style={{ flex: 1 }} />
              <Button
                title="Create"
                onPress={() => {
                  if (!venueForm.name) { Alert.alert('Error', 'Venue name required'); return; }
                  createVenueMutation.mutate(venueForm);
                }}
                loading={createVenueMutation.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}
