import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const TIERS = [
  {
    name: 'online',
    label: 'Online',
    price: '$10/mo',
    color: COLORS.tierOnline,
    features: ['Event access', 'Community forums', 'Newsletter'],
  },
  {
    name: 'tdh',
    label: 'The District House',
    price: '$25/mo',
    color: COLORS.tierTDH,
    features: ['All Online perks', '2 guest passes/year', 'Early event access', 'Member discounts'],
  },
  {
    name: 'marquee',
    label: 'Marquee',
    price: '$50/mo',
    color: COLORS.tierMarquee,
    features: ['All TDH perks', '6 guest passes/year', 'VIP areas', 'Workshop access', 'Exclusive content'],
  },
  {
    name: 'business',
    label: 'Business',
    price: '$100/mo',
    color: COLORS.tierBusiness,
    features: ['All Marquee perks', '12 guest passes/year', 'Priority everything', 'Private events', 'Direct support line'],
  },
];

export default function MembershipsScreen({ navigation }: any) {
  const { user } = useAuth();

  const { data: member } = useQuery({
    queryKey: ['my-membership'],
    queryFn: async () => {
      if (!user) return null;
      const members = await base44.entities.Member.filter({ created_by: user.email });
      return members[0] || null;
    },
    enabled: !!user,
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Memberships" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl, textAlign: 'center' }}>
        Join the D216 community and unlock exclusive perks
      </Text>

      {member && (
        <Card variant="highlighted" style={{ marginBottom: SPACING.xl, padding: SPACING.lg }}>
          <Text style={{ color: COLORS.primary, fontSize: 13, fontWeight: '600', marginBottom: SPACING.xs }}>YOUR MEMBERSHIP</Text>
          <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold' }}>
            {member.membership_tier || 'No active plan'}
          </Text>
          {member.guests_remaining != null && (
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.sm }}>
              Guest passes remaining: {member.guests_remaining}
            </Text>
          )}
        </Card>
      )}

      {TIERS.map((tier) => {
        const isCurrent = member?.membership_tier === tier.name;
        return (
          <Card
            key={tier.name}
            style={{
              marginBottom: SPACING.lg,
              padding: SPACING.lg,
              borderWidth: isCurrent ? 2 : 1,
              borderColor: isCurrent ? tier.color : tier.color + '40',
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md }}>
              <Text style={{ color: tier.color, fontSize: 20, fontWeight: 'bold' }}>{tier.label}</Text>
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600' }}>{tier.price}</Text>
            </View>

            {tier.features.map((feature, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs }}>
                <Icon name="check" size={14} color={tier.color} style={{ marginRight: SPACING.sm }} />
                <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>{feature}</Text>
              </View>
            ))}

            {isCurrent ? (
              <Badge color={tier.color} style={{ marginTop: SPACING.md, alignSelf: 'flex-start' }}>
                Current Plan
              </Badge>
            ) : (
              <Button
                title="Subscribe"
                variant="outline"
                onPress={() => Linking.openURL('https://app.district216.com/membership')}
                style={{ marginTop: SPACING.md }}
              />
            )}
          </Card>
        );
      })}
    </ScrollView>
  );
}
