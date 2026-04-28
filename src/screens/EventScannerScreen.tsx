import React, { useState, useRef } from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { useTonightEvent } from '../hooks/useTonightEvent';

export default function EventScannerScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lastResult, setLastResult] = useState<{ success: boolean; message: string } | null>(null);
  const cooldownRef = useRef(false);

  const { data: tonightEvent } = useTonightEvent();

  const checkInMutation = useMutation({
    mutationFn: async (qrData: string) => {
      // QR data expected format: JSON with { rsvp_id, user_email, event_id }
      let parsed: any;
      try {
        parsed = JSON.parse(qrData);
      } catch {
        throw new Error('Invalid QR code format');
      }

      if (!tonightEvent) throw new Error('No active event selected');

      // Verify RSVP exists
      const { data: rsvps, error: rsvpErr } = await supabase.from('rsvps').select('*').eq('id', parsed.rsvp_id || parsed.id).limit(1);
      if (rsvpErr) throw rsvpErr;
      if (!rsvps || rsvps.length === 0) throw new Error('RSVP not found');
      const rsvp = rsvps[0];

      const { error: ciErr } = await supabase.from('event_check_ins').insert({
        event_id: tonightEvent.id,
        user_name: rsvp.user_name || parsed.name || 'Guest',
        user_email: rsvp.user_email || parsed.email || '',
        check_in_method: 'qr_code',
        check_in_time: new Date().toISOString(),
      });
      if (ciErr) throw ciErr;

      const { error: rsvpUpdateErr } = await supabase.from('rsvps').update({ status: 'checked_in' }).eq('id', rsvp.id);
      if (rsvpUpdateErr) throw rsvpUpdateErr;

      return { name: rsvp.user_name || parsed.name || 'Guest' };
    },
    onSuccess: (data) => {
      setLastResult({ success: true, message: `${data.name} checked in!` });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['event-rsvps'] });
    },
    onError: (err: any) => {
      setLastResult({ success: false, message: err.message || 'Check-in failed' });
    },
  });

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (cooldownRef.current) return;
    cooldownRef.current = true;
    setScanned(true);
    checkInMutation.mutate(data);

    // Reset cooldown after 3 seconds to allow next scan
    setTimeout(() => {
      cooldownRef.current = false;
      setScanned(false);
    }, 3000);
  };

  // Permission not yet determined
  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <Text style={{ color: COLORS.textSecondary }}>Requesting camera permission...</Text>
      </View>
    );
  }

  // Permission denied
  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Card style={{ padding: SPACING.xl, alignItems: 'center', width: '100%' }}>
          <Icon name="camera" size={56} color={COLORS.textSecondary} style={{ marginBottom: SPACING.lg }} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.sm }}>
            Camera Access Required
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: SPACING.xl }}>
            Grant camera permission to scan QR codes for event check-in.
          </Text>
          <Button title="Grant Permission" onPress={requestPermission} style={{ width: '100%', marginBottom: SPACING.md }} />
          <Button title="Back" variant="outline" onPress={() => navigation.goBack()} style={{ width: '100%' }} />
        </Card>
      </View>
    );
  }

  // No event selected
  if (!tonightEvent) {
    return (
      <View style={styles.centerContainer}>
        <Card style={{ padding: SPACING.xl, alignItems: 'center', width: '100%' }}>
          <Icon name="warning" size={56} color={COLORS.warning || '#FFA500'} style={{ marginBottom: SPACING.lg }} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.sm }}>
            No Event Selected
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: SPACING.xl }}>
            Set an event as "Tonight's List" before scanning.
          </Text>
          <Button title="Back" variant="outline" onPress={() => navigation.goBack()} style={{ width: '100%' }} />
        </Card>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Header */}
      <View style={{ padding: SPACING.lg, paddingTop: SPACING.xl, alignItems: 'center' }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
          Scan QR Code
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }}>
          {tonightEvent.title}
        </Text>
      </View>

      {/* Camera */}
      <View style={{ flex: 1, marginHorizontal: SPACING.lg, borderRadius: RADIUS.lg, overflow: 'hidden' }}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        />
        {/* Scan overlay */}
        <View style={styles.scanOverlay}>
          <View style={styles.scanFrame} />
        </View>
      </View>

      {/* Result */}
      <View style={{ padding: SPACING.lg, alignItems: 'center', minHeight: 120 }}>
        {lastResult && (
          <View style={{
            backgroundColor: lastResult.success ? COLORS.success + '20' : COLORS.error + '20',
            borderWidth: 1,
            borderColor: lastResult.success ? COLORS.success : COLORS.error,
            borderRadius: RADIUS.md,
            padding: SPACING.md,
            width: '100%',
            alignItems: 'center',
            marginBottom: SPACING.md,
          }}>
            <Text style={{
              color: lastResult.success ? COLORS.success : COLORS.error,
              fontSize: 16,
              fontWeight: 'bold',
            }}>
              {lastResult.message}
            </Text>
          </View>
        )}

        {scanned && (
          <Button
            title="Scan Another"
            onPress={() => { setScanned(false); setLastResult(null); }}
            style={{ width: '100%', marginBottom: SPACING.sm }}
          />
        )}

        <Button
          title="Back to Check-In"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={{ width: '100%' }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    backgroundColor: 'transparent',
  },
});
