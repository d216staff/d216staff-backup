import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Vibration, ScrollView, TouchableOpacity } from 'react-native';
import Toast from 'react-native-toast-message';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { useTonightEvent } from '../hooks/useTonightEvent';

/**
 * EventScannerScreen — robust ticket QR/barcode scanner.
 *
 * Supports THREE QR formats:
 *   1. Eventbrite numeric barcode (e.g. "1234567890123") — looked up via rsvps.check_in_code
 *   2. Humanitix ticket reference (e.g. "HX-XXXX") — looked up via rsvps.check_in_code
 *   3. D216 in-app JSON QR ({ rsvp_id, event_id, email })
 *
 * Optional route param `event` overrides "tonight's event" so staff can
 * scan tickets for any specific event from EventDetail.
 */
export default function EventScannerScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [permission, requestPermission] = useCameraPermissions();
  const [paused, setPaused] = useState(false);
  const cooldownRef = useRef(false);
  const flashAnim = useRef(new Animated.Value(0)).current;
  const [scanLog, setScanLog] = useState<Array<{ ok: boolean; name: string; ticket?: string; time: string }>>([]);

  const { data: tonightEvent } = useTonightEvent();
  const event = route?.params?.event || tonightEvent;

  // Live count of check-ins for this event (auto-refreshes every 10s)
  const { data: liveCheckIns = [] } = useQuery({
    queryKey: ['scanner-live-count', event?.id],
    queryFn: async () => {
      if (!event) return [];
      const { data } = await supabase
        .from('event_check_ins')
        .select('id')
        .eq('event_id', event.id)
        .is('checked_out_at', null);
      return data ?? [];
    },
    enabled: !!event,
    refetchInterval: 10_000,
  });

  const flash = () => {
    flashAnim.setValue(0);
    Animated.sequence([
      Animated.timing(flashAnim, { toValue: 1, duration: 150, useNativeDriver: false }),
      Animated.timing(flashAnim, { toValue: 0, duration: 600, useNativeDriver: false }),
    ]).start();
  };

  const checkInMutation = useMutation({
    mutationFn: async (code: string) => {
      if (!event) throw new Error('No active event');
      const trimmed = code.trim();
      let rsvp: any = null;

      // 1) JSON (D216 in-app QR)
      try {
        const parsed = JSON.parse(trimmed);
        const id = parsed.rsvp_id || parsed.id;
        if (id) {
          const { data } = await supabase.from('rsvps').select('*').eq('id', id).limit(1);
          if (data && data.length) rsvp = data[0];
        }
      } catch {
        /* not JSON, fall through */
      }

      // 2) Plain barcode → check_in_code lookup (Eventbrite, Humanitix)
      if (!rsvp) {
        const { data } = await supabase
          .from('rsvps')
          .select('*')
          .eq('event_id', event.id)
          .eq('check_in_code', trimmed)
          .limit(1);
        if (data && data.length) rsvp = data[0];
      }

      // 3) Suffix fallback (some QR readers prepend characters)
      if (!rsvp) {
        const { data } = await supabase
          .from('rsvps')
          .select('*')
          .eq('event_id', event.id)
          .ilike('check_in_code', `%${trimmed}%`)
          .limit(1);
        if (data && data.length) rsvp = data[0];
      }

      // 4) On-demand Eventbrite API lookup (no webhook needed)
      if (!rsvp && (event as any).eventbrite_id) {
        const { data: lookup, error: lookupErr } = await supabase.functions.invoke('sync-eventbrite', {
          body: { event_id: event.id, mode: 'lookup_barcode', barcode: trimmed },
        });
        if (lookupErr) {
          // Surface a clearer error if the function rejected
          throw new Error(lookupErr.message || 'Eventbrite lookup failed');
        }
        if (lookup?.found && lookup.cancelled) {
          throw new Error(`Ticket is ${lookup.attendee?.status || 'cancelled'}`);
        }
        if (lookup?.found && lookup.rsvp_id) {
          const { data } = await supabase.from('rsvps').select('*').eq('id', lookup.rsvp_id).limit(1);
          if (data && data.length) rsvp = data[0];
        }
      }

      if (!rsvp) throw new Error('Ticket not found for this event');
      if (rsvp.status === 'cancelled' || rsvp.status === 'refunded') {
        throw new Error(`Ticket is ${rsvp.status}`);
      }

      // Already checked in?
      const { data: existing } = await supabase
        .from('event_check_ins')
        .select('id')
        .eq('event_id', event.id)
        .eq('user_email', rsvp.user_email || '')
        .is('checked_out_at', null)
        .limit(1);
      if (existing && existing.length > 0) {
        throw new Error(`${rsvp.user_name || 'Guest'} already checked in`);
      }

      const { error: ciErr } = await supabase.from('event_check_ins').insert({
        event_id: event.id,
        user_name: rsvp.user_name || 'Guest',
        user_email: rsvp.user_email || '',
        check_in_method: 'qr_code',
        check_in_time: new Date().toISOString(),
      });
      if (ciErr) throw ciErr;

      await supabase.from('rsvps').update({ status: 'checked_in' }).eq('id', rsvp.id);

      const ticketSource = rsvp.source ||
        (rsvp.check_in_code?.startsWith('EB-') ? 'eventbrite' :
         rsvp.check_in_code?.startsWith('HX-') ? 'humanitix' : 'app');

      return { name: rsvp.user_name || 'Guest', ticket: ticketSource };
    },
    onSuccess: (data) => {
      Vibration.vibrate(60);
      flash();
      Toast.show({
        type: 'success',
        text1: '✓ Checked In',
        text2: `${data.name}${data.ticket && data.ticket !== 'app' ? ` · ${data.ticket}` : ''}`,
        position: 'top',
        visibilityTime: 1800,
      });
      setScanLog((prev) => [
        { ok: true, name: data.name, ticket: data.ticket, time: new Date().toLocaleTimeString() },
        ...prev,
      ].slice(0, 5));
      queryClient.invalidateQueries({ queryKey: ['scanner-live-count'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins-detail'] });
      queryClient.invalidateQueries({ queryKey: ['event-rsvps'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-check-ins'] });
    },
    onError: (err: any) => {
      Vibration.vibrate([0, 100, 80, 100]);
      flash();
      Toast.show({
        type: 'error',
        text1: 'Scan Failed',
        text2: err.message || 'Try again',
        position: 'top',
        visibilityTime: 2400,
      });
      setScanLog((prev) => [
        { ok: false, name: err.message, time: new Date().toLocaleTimeString() },
        ...prev,
      ].slice(0, 5));
    },
  });

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (cooldownRef.current || paused) return;
    cooldownRef.current = true;
    checkInMutation.mutate(data);
    setTimeout(() => { cooldownRef.current = false; }, 1500);
  };

  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <Text style={{ color: COLORS.textSecondary }}>Requesting camera permission…</Text>
      </View>
    );
  }
  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Card style={{ padding: SPACING.xl, alignItems: 'center', width: '100%' }}>
          <Icon name="camera" size={56} color={COLORS.textSecondary} style={{ marginBottom: SPACING.lg }} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.sm }}>
            Camera Access Required
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: SPACING.xl }}>
            Grant camera permission to scan QR codes and ticket barcodes.
          </Text>
          <Button title="Grant Permission" onPress={requestPermission} fullWidth />
          <View style={{ height: SPACING.sm }} />
          <Button title="Back" variant="outline" onPress={() => navigation.goBack()} fullWidth />
        </Card>
      </View>
    );
  }
  if (!event) {
    return (
      <View style={styles.centerContainer}>
        <Card style={{ padding: SPACING.xl, alignItems: 'center', width: '100%' }}>
          <Icon name="warning" size={56} color={COLORS.warning} style={{ marginBottom: SPACING.lg }} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.sm }}>
            No Event Selected
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: SPACING.xl }}>
            Open an event and tap "Scan Tickets," or set an event as Tonight's List.
          </Text>
          <Button title="Back" variant="outline" onPress={() => navigation.goBack()} fullWidth />
        </Card>
      </View>
    );
  }

  const flashColor = flashAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(0,0,0,0)', COLORS.success + '70'],
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Header */}
      <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, paddingBottom: SPACING.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '800' }}>Scan Tickets</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
              {event.title}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: COLORS.success, fontWeight: '800', fontSize: 22 }}>{liveCheckIns.length}</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>checked in</Text>
          </View>
        </View>
      </View>

      {/* Camera */}
      <View style={{ flex: 1, marginHorizontal: SPACING.lg, borderRadius: RADIUS.lg, overflow: 'hidden', position: 'relative' }}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr', 'pdf417', 'code128', 'code39', 'ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={paused || checkInMutation.isPending ? undefined : handleBarCodeScanned}
        />
        <View style={styles.scanOverlay} pointerEvents="none">
          <View style={styles.scanFrame}>
            <View style={[styles.corner, { top: -2, left: -2, borderTopWidth: 4, borderLeftWidth: 4 }]} />
            <View style={[styles.corner, { top: -2, right: -2, borderTopWidth: 4, borderRightWidth: 4 }]} />
            <View style={[styles.corner, { bottom: -2, left: -2, borderBottomWidth: 4, borderLeftWidth: 4 }]} />
            <View style={[styles.corner, { bottom: -2, right: -2, borderBottomWidth: 4, borderRightWidth: 4 }]} />
          </View>
        </View>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFillObject, { backgroundColor: flashColor }]}
        />
        <View style={{ position: 'absolute', top: SPACING.sm, left: SPACING.sm, flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.8} style={styles.chip}>
            <Icon name="back" size={14} color={COLORS.white} />
            <Text style={styles.chipText}>Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setPaused(!paused)}
            activeOpacity={0.8}
            style={[styles.chip, { backgroundColor: paused ? COLORS.warning + 'd0' : 'rgba(0,0,0,0.55)' }]}
          >
            <Icon name={paused ? 'play' : 'pause'} size={14} color={COLORS.white} />
            <Text style={styles.chipText}>{paused ? 'Resume' : 'Pause'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent scans log */}
      <View style={{ paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, maxHeight: 180 }}>
        {scanLog.length === 0 ? (
          <Text style={{ color: COLORS.textMuted, fontSize: 12, textAlign: 'center', paddingVertical: SPACING.md }}>
            Point camera at a ticket QR or Eventbrite barcode
          </Text>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {scanLog.map((entry, i) => (
              <View
                key={i}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: entry.ok ? COLORS.success + '15' : COLORS.error + '15',
                  borderRadius: RADIUS.sm,
                  borderLeftWidth: 3,
                  borderLeftColor: entry.ok ? COLORS.success : COLORS.error,
                  padding: 8,
                  marginBottom: 4,
                }}
              >
                <Icon
                  name={entry.ok ? 'checkmark-circle' : 'close'}
                  size={14}
                  color={entry.ok ? COLORS.success : COLORS.error}
                  style={{ marginRight: 8 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
                    {entry.name}
                  </Text>
                  {entry.ticket && entry.ticket !== 'app' && (
                    <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>{entry.ticket}</Text>
                  )}
                </View>
                <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>{entry.time}</Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1, backgroundColor: COLORS.background,
    justifyContent: 'center', alignItems: 'center', padding: SPACING.xl,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center', alignItems: 'center',
  },
  scanFrame: {
    width: 240, height: 240,
    borderRadius: RADIUS.lg,
    backgroundColor: 'transparent',
  },
  corner: {
    position: 'absolute',
    width: 28, height: 28,
    borderColor: COLORS.primary,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  chipText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
});
