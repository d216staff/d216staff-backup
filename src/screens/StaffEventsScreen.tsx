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
import { format } from 'date-fns';

export default function StaffEventsScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '', date: '', location: '', event_type: 'regular',
    description: '', eventbrite_event_id: '', humanitix_event_id: '',
  });

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list('-date', 100),
    enabled: !!user,
  });

  const setTonightListMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const allEvents = await base44.entities.Event.list();
      const updates: Promise<any>[] = [];
      for (const e of allEvents) {
        if (e.is_tonight_list && e.id !== eventId) {
          updates.push(base44.entities.Event.update(e.id, { is_tonight_list: false }));
        }
      }
      await Promise.all(updates);
      return base44.entities.Event.update(eventId, { is_tonight_list: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-event'] });
      Alert.alert("Tonight's List updated!");
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: (eventId: string) => base44.entities.Event.delete(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      Alert.alert('Event deleted');
    },
  });

  const createEventMutation = useMutation({
    mutationFn: (data: any) => base44.entities.Event.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowCreateEvent(false);
      setEventForm({ title: '', date: '', location: '', event_type: 'regular', description: '', eventbrite_event_id: '', humanitix_event_id: '' });
      Alert.alert('Event created!');
    },
  });

  const syncEventbriteMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const response = await base44.functions.invoke('syncEventbrite', { event_id: eventId });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      Alert.alert('Eventbrite data synced!');
    },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const syncHumanitixMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const response = await base44.functions.invoke('syncHumanitix', { event_id: eventId });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      Alert.alert('Humanitix sync completed!');
    },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  if (isLoading) return <LoadingScreen message="Loading Events..." />;

  const now = new Date();
  const filteredEvents = events.filter((e: any) =>
    !searchTerm || e.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const upcomingEvents = filteredEvents.filter((e: any) => new Date(e.date) >= now)
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const pastEvents = filteredEvents.filter((e: any) => new Date(e.date) < now);

  const EVENT_TYPES = ['regular', 'workshop', 'meetup', 'marquee', 'social', 'other'];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Event Management" onBack={() => navigation.goBack()} />

      {/* Actions */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button title="+ Create Event" onPress={() => setShowCreateEvent(true)} style={{ flex: 1 }} />
      </View>

      <SearchBar value={searchTerm} onChangeText={setSearchTerm} placeholder="Search events..." />

      {/* Upcoming Events */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
        <Icon name="calendar" size={20} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
          Upcoming Events ({upcomingEvents.length})
        </Text>
      </View>
      {upcomingEvents.map((event: any) => (
        <Card key={event.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: 'bold' }}>{event.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs }}>
                <Icon name="calendar" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                  {format(new Date(event.date), "MMM d, yyyy 'at' h:mm a")}
                </Text>
              </View>
              {event.location && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                  <Icon name="location" size={12} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                  <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{event.location}</Text>
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.sm, flexWrap: 'wrap' }}>
                <Badge color={event.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>
                  {event.event_type?.replace('_', ' ')}
                </Badge>
                {event.is_tonight_list && <Badge color={COLORS.warning}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name="star" size={12} color={COLORS.white} style={{ marginRight: 2 }} /><Text style={{ color: COLORS.white }}>Tonight</Text></View></Badge>}
                {event.eventbrite_event_id && <Badge color={COLORS.orange}>Eventbrite</Badge>}
                {event.humanitix_event_id && <Badge color={COLORS.cyan}>Humanitix</Badge>}
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, flexWrap: 'wrap' }}>
            {!event.is_tonight_list && (
              <Button
                title="Set Tonight"
                size="sm"
                variant="outline"
                onPress={() => setTonightListMutation.mutate(event.id)}
              />
            )}
            {event.eventbrite_event_id && (
              <Button
                title="Sync EB"
                size="sm"
                variant="outline"
                onPress={() => syncEventbriteMutation.mutate(event.id)}
              />
            )}
            {event.humanitix_event_id && (
              <Button
                title="Sync HX"
                size="sm"
                variant="outline"
                onPress={() => syncHumanitixMutation.mutate(event.id)}
              />
            )}
            <Button
              title="Delete"
              size="sm"
              variant="danger"
              onPress={() => {
                Alert.alert('Delete Event', `Delete "${event.title}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteEventMutation.mutate(event.id) },
                ]);
              }}
            />
          </View>
        </Card>
      ))}

      {/* Past Events */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
        <Icon name="document" size={20} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
          Past Events ({pastEvents.length})
        </Text>
      </View>
      {pastEvents.slice(0, 20).map((event: any) => (
        <Card key={event.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md, opacity: 0.7 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600' }}>{event.title}</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 2 }}>
                {format(new Date(event.date), 'MMM d, yyyy')}
              </Text>
            </View>
            <Badge color={COLORS.textMuted}>{event.event_type?.replace('_', ' ')}</Badge>
          </View>
        </Card>
      ))}

      {/* Create Event Modal */}
      <Modal visible={showCreateEvent} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView>
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.lg }}>Create Event</Text>

              <Input label="Title" value={eventForm.title} onChangeText={(v: string) => setEventForm({ ...eventForm, title: v })} />
              <Input label="Date (YYYY-MM-DD HH:MM)" value={eventForm.date} onChangeText={(v: string) => setEventForm({ ...eventForm, date: v })} style={{ marginTop: SPACING.md }} />
              <Input label="Location" value={eventForm.location} onChangeText={(v: string) => setEventForm({ ...eventForm, location: v })} style={{ marginTop: SPACING.md }} />
              <Input label="Description" value={eventForm.description} onChangeText={(v: string) => setEventForm({ ...eventForm, description: v })} multiline style={{ marginTop: SPACING.md }} />

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Event Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {EVENT_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => setEventForm({ ...eventForm, event_type: type })}
                    style={{
                      paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full,
                      backgroundColor: eventForm.event_type === type ? COLORS.primary : COLORS.cardBg,
                      marginRight: SPACING.sm,
                    }}
                  >
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{type}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Input label="Eventbrite Event ID (optional)" value={eventForm.eventbrite_event_id} onChangeText={(v: string) => setEventForm({ ...eventForm, eventbrite_event_id: v })} style={{ marginTop: SPACING.md }} />
              <Input label="Humanitix Event ID (optional)" value={eventForm.humanitix_event_id} onChangeText={(v: string) => setEventForm({ ...eventForm, humanitix_event_id: v })} style={{ marginTop: SPACING.md }} />

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => setShowCreateEvent(false)} style={{ flex: 1 }} />
                <Button
                  title="Create"
                  onPress={() => {
                    if (!eventForm.title || !eventForm.date) { Alert.alert('Error', 'Title and date are required'); return; }
                    createEventMutation.mutate(eventForm);
                  }}
                  loading={createEventMutation.isPending}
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
