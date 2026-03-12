import React from 'react';
import { View, Text, ScrollView, Linking } from 'react-native';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const PLANS = [
  { name: 'INITIATE', price: '$10/mo', guests: 0, color: COLORS.blue },
  { name: 'ACOLYTE', price: '$25/mo', guests: 2, color: COLORS.purple },
  { name: 'ADEPT', price: '$50/mo', guests: 6, color: COLORS.primary },
  { name: 'ARCHON', price: '$100/mo', guests: 12, color: COLORS.warning },
];

export default function AdminPlansScreen({ navigation }: any) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Subscription Plans" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
        Manage membership plans — plans are configured via WooCommerce
      </Text>

      {PLANS.map((plan) => (
        <Card key={plan.name} style={{ marginBottom: SPACING.lg, padding: SPACING.lg, borderLeftWidth: 3, borderLeftColor: plan.color }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md }}>
            <Text style={{ color: plan.color, fontSize: 22, fontWeight: 'bold' }}>{plan.name}</Text>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600' }}>{plan.price}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: SPACING.md }}>
            <Badge color={plan.color}>{plan.guests} guest passes/yr</Badge>
          </View>
        </Card>
      ))}

      <Button
        title="Manage in WooCommerce"
        variant="outline"
        onPress={() => Linking.openURL('https://app.district216.com/wp-admin/edit.php?post_type=product')}
        style={{ marginTop: SPACING.md }}
      />
    </ScrollView>
  );
}
