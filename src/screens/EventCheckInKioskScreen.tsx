import React, { useState } from 'react';
import { View, Text, TextInput, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { useTonightEvent } from '../hooks/useTonightEvent';

export default function EventCheckInKioskScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [pinInput, setPinInput] = useState('');
  const [lastResult, setLastResult] = useState<{ success: boolean; name: string } | null>(null);

  const { data: tonightEvent } = useTonightEvent();

  const { data: rsvps = [] } = useQuery({
    queryKey: ['kiosk-rsvps', tonightEvent?.id],
    queryFn: async () => { const { data, error } = await supabase.from('rsvps').select('*').eq('event_id', tonightEvent.id); if (error) throw error; return data ?? []; },
    enabled: !!tonightEvent,
  });

  const checkInMutation = useMutation({
    mutationFn: async (rsvp: any) => {
      const { error } = await supabase.from('event_check_ins').insert({
        event_id: tonightEvent.id,
        user_email: rsvp.user_email,
        user_name: rsvp.user_name,
        check_in_time: new Date().toISOString(),
        check_in_method: 'kiosk',
      });
      if (error) throw error;
      return rsvp;
    },
    onSuccess: (rsvp: any) => {
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      setLastResult({ success: true, name: rsvp.user_name });
      setPinInput('');
      setTimeout(() => setLastResult(null), 3000);
    },
  });

  const handlePinSubmit = () => {
    if (!pinInput || pinInput.length !== 5) {
      setLastResult({ success: false, name: 'Invalid PIN' });
      setTimeout(() => setLastResult(null), 3000);
      return;
    }
    const rsvp = rsvps.find((r: any) => r.pin === pinInput);
    if (rsvp) {
      checkInMutation.mutate(rsvp);
    } else {
      setLastResult({ success: false, name: 'PIN not found' });
      setPinInput('');
      setTimeout(() => setLastResult(null), 3000);
    }
  };

  return (
    <View style={{
      flex: 1,
      backgroundColor: COLORS.background,
      justifyContent: 'center',
      alignItems: 'center',
      padding: SPACING.xl,
    }}>
      {/* Kiosk Header */}
      <Text style={{ color: COLORS.white, fontSize: 36, fontWeight: 'bold', marginBottom: SPACING.sm }}>
        D216
      </Text>
      {tonightEvent && (
        <Text style={{ color: COLORS.secondary, fontSize: 16, marginBottom: SPACING.xl, textAlign: 'center' }}>
          {tonightEvent.title}
        </Text>
      )}

      {/* Result Feedback */}
      {lastResult && (
        <View style={{
          backgroundColor: lastResult.success ? COLORS.success + '30' : COLORS.error + '30',
          borderWidth: 1,
          borderColor: lastResult.success ? COLORS.success : COLORS.error,
          borderRadius: RADIUS.lg,
          padding: SPACING.lg,
          marginBottom: SPACING.xl,
          width: '100%',
          alignItems: 'center',
        }}>
          <Text style={{ fontSize: 48, marginBottom: SPACING.sm }}>
            {lastResult.success ? <Icon name="check-circle" size={48} color={COLORS.success} /> : <Icon name="error" size={48} color={COLORS.error} />}
          </Text>
          <Text style={{
            color: lastResult.success ? COLORS.success : COLORS.error,
            fontSize: 20,
            fontWeight: 'bold',
          }}>
            {lastResult.success ? `Welcome, ${lastResult.name}!` : lastResult.name}
          </Text>
        </View>
      )}

      {/* PIN Input */}
      <Text style={{ color: COLORS.textSecondary, fontSize: 16, marginBottom: SPACING.md }}>
        Enter your 5-digit PIN
      </Text>
      <TextInput
        value={pinInput}
        onChangeText={setPinInput}
        keyboardType="number-pad"
        maxLength={5}
        placeholder="_ _ _ _ _"
        placeholderTextColor={COLORS.textMuted}
        style={{
          backgroundColor: COLORS.primary + '20',
          borderWidth: 2,
          borderColor: COLORS.primary + '60',
          borderRadius: RADIUS.xl,
          color: COLORS.white,
          fontSize: 48,
          textAlign: 'center',
          padding: SPACING.xl,
          width: '100%',
          letterSpacing: 16,
          marginBottom: SPACING.xl,
        }}
        onSubmitEditing={handlePinSubmit}
      />

      <Button
        title="CHECK IN"
        onPress={handlePinSubmit}
        loading={checkInMutation.isPending}
        style={{ width: '100%', paddingVertical: SPACING.lg }}
      />

      <Button
        title="Exit Kiosk"
        variant="ghost"
        onPress={() => navigation.goBack()}
        style={{ marginTop: SPACING.xl }}
      />
    </View>
  );
}
