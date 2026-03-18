import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal, Image, ImageBackground } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { HeaderBack, SearchBar, LoadingScreen, StatsCard } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const EMPTY_FORM = {
  title: '', date: '', end_date: '', location: '', event_type: 'regular',
  description: '', eventbrite_event_id: '', humanitix_event_id: '',
  category: '', venue_id: '', capacity: '', ticket_price: '',
  ticket_url: '', image_url: '', is_featured: false, is_members_only: false,
};

const EVENT_TYPES = ['regular', 'workshop', 'meetup', 'marquee', 'social', 'networking', 'other'];
const CATEGORIES = ['music', 'art', 'tech', 'food', 'culture', 'wellness', 'business', 'social', 'other'];

export default function StaffEventsScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [eventForm, setEventForm] = useState({ ...EMPTY_FORM });

  useEffect(() => {
    if (route?.params?.openCreate) {
      setEditingEvent(null);
      setEventForm({ ...EMPTY_FORM });
      setShowForm(true);
      navigation.setParams({ openCreate: undefined });
    }
  }, [route?.params?.openCreate]);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list('-date', 200),
    enabled: !!user,
  });

  const { data: venues = [] } = useQuery({
    queryKey: ['venues'],
    queryFn: () => base44.entities.Venue.list(),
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

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      const payload = { ...data };
      if (payload.capacity) payload.capacity = parseInt(payload.capacity, 10);
      if (payload.ticket_price) payload.ticket_price = parseFloat(payload.ticket_price);
      if (editingEvent) return base44.entities.Event.update(editingEvent.id, payload);
      return base44.entities.Event.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowForm(false);
      setEditingEvent(null);
      setEventForm({ ...EMPTY_FORM });
      Alert.alert(editingEvent ? 'Event updated!' : 'Event created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const syncEventbriteMutation = useMutation({
    mutationFn: async (eventId: string) => base44.functions.invoke('syncEventbrite', { event_id: eventId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      Alert.alert('Eventbrite data synced!');
    },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const syncHumanitixMutation = useMutation({
    mutationFn: async (eventId: string) => base44.functions.invoke('syncHumanitix', { event_id: eventId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      Alert.alert('Humanitix sync completed!');
    },
    onError: (error: any) => Alert.alert('Sync failed', error.message),
  });

  const openEdit = (event: any) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title || '',
      date: event.date || '',
      end_date: event.end_date || '',
      location: event.location || '',
      event_type: event.event_type || 'regular',
      description: event.description || '',
      eventbrite_event_id: event.eventbrite_event_id || '',
      humanitix_event_id: event.humanitix_event_id || '',
      category: event.category || '',
      venue_id: event.venue_id || '',
      capacity: event.capacity ? String(event.capacity) : '',
      ticket_price: event.ticket_price ? String(event.ticket_price) : '',
      ticket_url: event.ticket_url || '',
      image_url: event.image_url || '',
      is_featured: event.is_featured || false,
      is_members_only: event.is_members_only || false,
    });
    setShowForm(true);
  };

  if (isLoading) return <LoadingScreen message="Loading Events..." />;

  const now = new Date();
  const filteredEvents = events.filter((e: any) =>
    !searchTerm || e.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const upcomingEvents = filteredEvents.filter((e: any) => new Date(e.date) >= now)
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const pastEvents = filteredEvents.filter((e: any) => new Date(e.date) < now);

  const updateField = (key: string, val: any) => setEventForm((f) => ({ ...f, [key]: val }));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Event Management" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Upcoming" value={upcomingEvents.length} color={COLORS.primary} />
        <StatsCard title="Total" value={events.length} color={COLORS.secondary} />
        <StatsCard title="Tonight" value={events.filter((e: any) => e.is_tonight_list).length} color={COLORS.warning} />
      </View>

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button title="+ Create Event" onPress={() => { setEditingEvent(null); setEventForm({ ...EMPTY_FORM }); setShowForm(true); }} style={{ flex: 1 }} />
      </View>

      <SearchBar value={searchTerm} onChangeText={setSearchTerm} placeholder="Search events..." />

      {/* Upcoming */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
        <Icon name="calendar" size={20} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>Upcoming ({upcomingEvents.length})</Text>
      </View>
      {upcomingEvents.map((event: any) => (
        <EventCard
          key={event.id} event={event} onEdit={() => openEdit(event)}
          onDelete={() => Alert.alert('Delete Event', `Delete "${event.title}"?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteEventMutation.mutate(event.id) }])}
          onSetTonight={() => setTonightListMutation.mutate(event.id)}
          onSyncEB={event.eventbrite_event_id ? () => syncEventbriteMutation.mutate(event.id) : undefined}
          onSyncHX={event.humanitix_event_id ? () => syncHumanitixMutation.mutate(event.id) : undefined}
        />
      ))}

      {/* Past */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
        <Icon name="document" size={20} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>Past Events ({pastEvents.length})</Text>
      </View>
      {pastEvents.slice(0, 20).map((event: any) => (
        <EventCard key={event.id} event={event} onEdit={() => openEdit(event)}
          onDelete={() => Alert.alert('Delete Event', `Delete "${event.title}"?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteEventMutation.mutate(event.id) }])}
          past
        />
      ))}

      {/* Create / Edit Modal */}
      <Modal visible={showForm} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: SPACING.lg }}>
          <ScrollView bounces={false}>
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.lg }}>
                {editingEvent ? 'Edit Event' : 'Create Event'}
              </Text>

              <Input label="Title *" value={eventForm.title} onChangeText={(v: string) => updateField('title', v)} />
              <Input label="Start Date (YYYY-MM-DD HH:MM)" value={eventForm.date} onChangeText={(v: string) => updateField('date', v)} style={{ marginTop: SPACING.md }} placeholder="2025-06-15 20:00" />
              <Input label="End Date (optional)" value={eventForm.end_date} onChangeText={(v: string) => updateField('end_date', v)} style={{ marginTop: SPACING.md }} />
              <Input label="Location" value={eventForm.location} onChangeText={(v: string) => updateField('location', v)} style={{ marginTop: SPACING.md }} />
              <Input label="Description" value={eventForm.description} onChangeText={(v: string) => updateField('description', v)} multiline style={{ marginTop: SPACING.md }} />
              <Input label="Image URL" value={eventForm.image_url} onChangeText={(v: string) => updateField('image_url', v)} style={{ marginTop: SPACING.md }} />

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Event Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {EVENT_TYPES.map((type) => (
                  <TouchableOpacity key={type} onPress={() => updateField('event_type', type)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: eventForm.event_type === type ? COLORS.primary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{type}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity key={cat} onPress={() => updateField('category', cat)}
                    style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: eventForm.category === cat ? COLORS.secondary : COLORS.cardBg, marginRight: SPACING.sm }}>
                    <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {venues.length > 0 && (
                <>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.md, marginBottom: SPACING.xs }}>Venue</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <TouchableOpacity onPress={() => updateField('venue_id', '')}
                      style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: !eventForm.venue_id ? COLORS.primary : COLORS.cardBg, marginRight: SPACING.sm }}>
                      <Text style={{ color: COLORS.white }}>None</Text>
                    </TouchableOpacity>
                    {venues.map((v: any) => (
                      <TouchableOpacity key={v.id} onPress={() => updateField('venue_id', v.id)}
                        style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: eventForm.venue_id === v.id ? COLORS.primary : COLORS.cardBg, marginRight: SPACING.sm }}>
                        <Text style={{ color: COLORS.white }}>{v.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.md }}>
                <Input label="Capacity" value={eventForm.capacity} onChangeText={(v: string) => updateField('capacity', v)} keyboardType="number-pad" style={{ flex: 1 }} />
                <Input label="Ticket Price" value={eventForm.ticket_price} onChangeText={(v: string) => updateField('ticket_price', v)} keyboardType="decimal-pad" style={{ flex: 1 }} />
              </View>

              <Input label="Ticket URL" value={eventForm.ticket_url} onChangeText={(v: string) => updateField('ticket_url', v)} style={{ marginTop: SPACING.md }} />

              <View style={{ flexDirection: 'row', gap: SPACING.lg, marginTop: SPACING.lg }}>
                <TouchableOpacity onPress={() => updateField('is_featured', !eventForm.is_featured)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: eventForm.is_featured ? COLORS.warning : COLORS.textMuted, backgroundColor: eventForm.is_featured ? COLORS.warning : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {eventForm.is_featured && <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 12 }}>✓</Text>}
                  </View>
                  <Text style={{ color: COLORS.white, fontSize: 13 }}>Featured</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => updateField('is_members_only', !eventForm.is_members_only)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: eventForm.is_members_only ? COLORS.purple : COLORS.textMuted, backgroundColor: eventForm.is_members_only ? COLORS.purple : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {eventForm.is_members_only && <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 12 }}>✓</Text>}
                  </View>
                  <Text style={{ color: COLORS.white, fontSize: 13 }}>Members Only</Text>
                </TouchableOpacity>
              </View>

              <Input label="Eventbrite Event ID (optional)" value={eventForm.eventbrite_event_id} onChangeText={(v: string) => updateField('eventbrite_event_id', v)} style={{ marginTop: SPACING.md }} />
              <Input label="Humanitix Event ID (optional)" value={eventForm.humanitix_event_id} onChangeText={(v: string) => updateField('humanitix_event_id', v)} style={{ marginTop: SPACING.md }} />

              <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowForm(false); setEditingEvent(null); }} style={{ flex: 1 }} />
                <Button
                  title={editingEvent ? 'Update' : 'Create'}
                  onPress={() => {
                    if (!eventForm.title || !eventForm.date) { Alert.alert('Error', 'Title and date are required'); return; }
                    saveMutation.mutate(eventForm);
                  }}
                  loading={saveMutation.isPending}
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

function EventCard({ event, onEdit, onDelete, onSetTonight, onSyncEB, onSyncHX, past }: any) {
  const eventDate = new Date(event.date);
  return (
    <Card style={{ marginBottom: SPACING.md, padding: SPACING.md, opacity: past ? 0.7 : 1 }}>
      <TouchableOpacity onPress={onEdit} activeOpacity={0.7}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          {/* Thumbnail with date overlay */}
          <View style={{ width: 64, height: 64, borderRadius: RADIUS.sm, overflow: 'hidden', marginRight: SPACING.md, backgroundColor: COLORS.primary + '20' }}>
            {event.image_url ? (
              <ImageBackground source={{ uri: event.image_url }} style={{ width: 64, height: 64, justifyContent: 'flex-end' }} resizeMode="cover">
                <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 1, alignItems: 'center' }}>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 9, fontWeight: '700' }}>{format(eventDate, 'MMM d')}</Text>
                </View>
              </ImageBackground>
            ) : (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: COLORS.primary, fontSize: 16, fontWeight: '800' }}>{format(eventDate, 'd')}</Text>
                <Text style={{ color: COLORS.textMuted, fontSize: 9, fontWeight: '600', textTransform: 'uppercase' }}>{format(eventDate, 'MMM')}</Text>
              </View>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }} numberOfLines={2}>{event.title}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs }}>
              <Icon name="calendar" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                {format(eventDate, "MMM d, yyyy 'at' h:mm a")}
              </Text>
            </View>
            {event.location && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <Icon name="location" size={12} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.textMuted, fontSize: 12 }} numberOfLines={1}>{event.location}</Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.sm, flexWrap: 'wrap' }}>
              <Badge color={event.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>{event.event_type?.replace('_', ' ')}</Badge>
              {event.is_tonight_list && <Badge color={COLORS.warning}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name="star" size={12} color={COLORS.white} style={{ marginRight: 2 }} /><Text style={{ color: COLORS.white }}>Tonight</Text></View></Badge>}
              {event.is_featured && <Badge color={COLORS.orange}>Featured</Badge>}
              {event.is_members_only && <Badge color={COLORS.purple}>Members Only</Badge>}
              {event.eventbrite_event_id && <Badge color={COLORS.orange}>Eventbrite</Badge>}
              {event.humanitix_event_id && <Badge color={COLORS.cyan}>Humanitix</Badge>}
              {event.category && <Badge color={COLORS.blue}>{event.category}</Badge>}
            </View>
          </View>
          <TouchableOpacity onPress={onEdit} style={{ padding: 4 }}>
            <Icon name="edit" size={16} color={COLORS.secondary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, flexWrap: 'wrap' }}>
        {onSetTonight && !event.is_tonight_list && <Button title="Set Tonight" size="sm" variant="outline" onPress={onSetTonight} />}
        {onSyncEB && <Button title="Sync EB" size="sm" variant="outline" onPress={onSyncEB} />}
        {onSyncHX && <Button title="Sync HX" size="sm" variant="outline" onPress={onSyncHX} />}
        <Button title="Edit" size="sm" variant="outline" onPress={onEdit} />
        <Button title="Delete" size="sm" variant="danger" onPress={onDelete} />
      </View>
    </Card>
  );
}
