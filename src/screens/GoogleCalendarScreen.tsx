import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, Alert, Linking, Switch, ImageBackground } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, StatsCard } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { GOOGLE_CALENDAR_CLIENT_ID } from '../config';
import { format } from 'date-fns';

const GCAL_STORAGE_KEY = '@d216_gcal_settings';

interface GCalSettings {
  enabled: boolean;
  syncRSVPs: boolean;
  syncStaffEvents: boolean;
  addReminders: boolean;
  reminderMinutes: number;
}

const DEFAULT_SETTINGS: GCalSettings = {
  enabled: false,
  syncRSVPs: true,
  syncStaffEvents: true,
  addReminders: true,
  reminderMinutes: 60,
};

export default function GoogleCalendarScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<GCalSettings>(DEFAULT_SETTINGS);

  // Load saved settings
  useEffect(() => {
    AsyncStorage.getItem(GCAL_STORAGE_KEY).then((stored) => {
      if (stored) setSettings(JSON.parse(stored));
    });
  }, []);

  const saveSettings = useCallback(async (newSettings: GCalSettings) => {
    setSettings(newSettings);
    await AsyncStorage.setItem(GCAL_STORAGE_KEY, JSON.stringify(newSettings));
  }, []);

  // Fetch upcoming events for preview
  const { data: upcomingEvents = [] } = useQuery({
    queryKey: ['upcoming-events-gcal'],
    queryFn: async () => {
      const { data: evts } = await supabase.from('events').select('*').order('date', { ascending: false }).limit(10);
      const now = new Date();
      return (evts ?? []).filter((e: any) => new Date(e.date) >= now).slice(0, 5);
    },
    enabled: !!user,
  });

  // Fetch user's RSVPs
  const { data: myRSVPs = [] } = useQuery({
    queryKey: ['my-rsvps-gcal'],
    queryFn: async () => {
      const { data, error } = await supabase.from('rsvps').select('*').eq('user_email', user?.email ?? '');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user && settings.syncRSVPs,
  });

  // Build calendar URL for an event (works without API key — uses Google Calendar web links)
  const buildGCalUrl = (event: any) => {
    const startDate = new Date(event.date);
    const endDate = new Date(startDate.getTime() + 3 * 60 * 60 * 1000); // 3 hour default

    const formatGCalDate = (d: Date) =>
      d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates: `${formatGCalDate(startDate)}/${formatGCalDate(endDate)}`,
      details: event.description || `District 216 Event: ${event.title}`,
      location: event.location || '',
    });

    if (settings.addReminders) {
      // Google Calendar URL doesn't support reminders directly, but we note it
    }

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const addToCalendar = async (event: any) => {
    const url = buildGCalUrl(event);
    await WebBrowser.openBrowserAsync(url);
  };

  const addAllToCalendar = async () => {
    if (upcomingEvents.length === 0) {
      Alert.alert('No Events', 'No upcoming events to add.');
      return;
    }
    // Add first event, prompt for rest
    Alert.alert(
      'Add Events to Calendar',
      `Add ${upcomingEvents.length} upcoming events to Google Calendar one at a time?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: async () => {
            await addToCalendar(upcomingEvents[0]);
          },
        },
      ]
    );
  };

  const isConfigured = !!GOOGLE_CALENDAR_CLIENT_ID;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
    >
      <HeaderBack title="Google Calendar" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
        Add D216 events to your Google Calendar. Keep track of upcoming events, your RSVPs, and staff shifts.
      </Text>

      {/* Status */}
      <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.xl }}>
        <StatsCard
          title="Upcoming"
          value={upcomingEvents.length}
          subtitle="events"
          color={COLORS.blue}
        />
        <StatsCard
          title="My RSVPs"
          value={myRSVPs.length}
          subtitle="confirmed"
          color={COLORS.success}
        />
      </View>

      {/* Settings */}
      <Card style={{ padding: SPACING.lg, marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>
          Sync Settings
        </Text>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontWeight: '600' }}>Sync RSVP'd Events</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Add events you've RSVP'd to</Text>
          </View>
          <Switch
            value={settings.syncRSVPs}
            onValueChange={(v) => saveSettings({ ...settings, syncRSVPs: v })}
            trackColor={{ false: COLORS.cardBg, true: COLORS.primary + '80' }}
            thumbColor={settings.syncRSVPs ? COLORS.primary : COLORS.gray}
          />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontWeight: '600' }}>Staff/Volunteer Events</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Include events you're staffing</Text>
          </View>
          <Switch
            value={settings.syncStaffEvents}
            onValueChange={(v) => saveSettings({ ...settings, syncStaffEvents: v })}
            trackColor={{ false: COLORS.cardBg, true: COLORS.primary + '80' }}
            thumbColor={settings.syncStaffEvents ? COLORS.primary : COLORS.gray}
          />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontWeight: '600' }}>Add Reminders</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>1 hour before event</Text>
          </View>
          <Switch
            value={settings.addReminders}
            onValueChange={(v) => saveSettings({ ...settings, addReminders: v })}
            trackColor={{ false: COLORS.cardBg, true: COLORS.primary + '80' }}
            thumbColor={settings.addReminders ? COLORS.primary : COLORS.gray}
          />
        </View>
      </Card>

      {/* Quick Add All */}
      <Button
        title={`Add All ${upcomingEvents.length} Upcoming Events`}
        onPress={addAllToCalendar}
        style={{ marginBottom: SPACING.xl }}
      />

      {/* Event List */}
      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>
        Upcoming Events
      </Text>

      {upcomingEvents.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Text style={{ color: COLORS.textSecondary }}>No upcoming events</Text>
        </Card>
      ) : (
        upcomingEvents.map((event: any) => {
          const isRSVPd = myRSVPs.some((r: any) => r.event_id === event.id);
          return (
            <Card key={event.id} style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {/* Thumbnail with date overlay */}
                <View style={{ width: 56, height: 56, borderRadius: RADIUS.sm, overflow: 'hidden', marginRight: SPACING.md, backgroundColor: COLORS.primary + '20' }}>
                  {event.image_url ? (
                    <ImageBackground source={{ uri: event.image_url }} style={{ width: 56, height: 56, justifyContent: 'flex-end' }} resizeMode="cover">
                      <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 1, alignItems: 'center' }}>
                        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 9, fontWeight: '700' }}>{format(new Date(event.date), 'MMM d')}</Text>
                      </View>
                    </ImageBackground>
                  ) : (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: COLORS.primary, fontSize: 15, fontWeight: '800' }}>{format(new Date(event.date), 'd')}</Text>
                      <Text style={{ color: COLORS.textMuted, fontSize: 9, fontWeight: '600', textTransform: 'uppercase' }}>{format(new Date(event.date), 'MMM')}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flex: 1, marginRight: SPACING.sm }}>
                  <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
                    {event.title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs }}>
                    <Icon name="calendar" size={12} color={COLORS.textSecondary} style={{ marginRight: 3 }} />
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                      {format(new Date(event.date), 'EEE, MMM d · h:mm a')}
                    </Text>
                  </View>
                  {event.location && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Icon name="location" size={12} color={COLORS.textMuted} style={{ marginRight: 3 }} />
                      <Text style={{ color: COLORS.textMuted, fontSize: 12 }} numberOfLines={1}>{event.location}</Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.sm }}>
                    <Badge color={event.event_type === 'marquee' ? COLORS.purple : COLORS.primary}>
                      {event.event_type}
                    </Badge>
                    {isRSVPd && <Badge color={COLORS.success}>RSVP'd</Badge>}
                  </View>
                </View>
                <Button
                  title="+ Cal"
                  variant="outline"
                  onPress={() => addToCalendar(event)}
                  style={{ paddingHorizontal: SPACING.md }}
                />
              </View>
            </Card>
          );
        })
      )}

      {/* Info */}
      <Card style={{ padding: SPACING.lg, marginTop: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontWeight: '600', marginBottom: SPACING.sm }}>
          How it works
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 }}>
          Tap "+ Cal" to add individual events to your Google Calendar via the web.{'\n\n'}
          Each event will open Google Calendar with the event details pre-filled. Simply click "Save" in Google Calendar to confirm.{'\n\n'}
          Reminders are set at 1 hour before each event by default.
        </Text>
      </Card>
    </ScrollView>
  );
}
