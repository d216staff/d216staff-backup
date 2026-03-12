import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function CheckoutScreen({ navigation }: any) {
  const { user } = useAuth();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Checkout" onBack={() => navigation.goBack()} />

      <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
        <Icon name="cart" size={48} color={COLORS.secondary} style={{ marginBottom: SPACING.md }} />
        <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.sm }}>Checkout</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: SPACING.xl }}>
          Complete your purchase through our secure web checkout
        </Text>
        <Button
          title="Go to Checkout"
          onPress={() => Linking.openURL('https://app.district216.com/checkout')}
        />
      </Card>
    </ScrollView>
  );
}
