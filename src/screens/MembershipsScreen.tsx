import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

/* ── tier header images from D216 Media ── */
const TIER_IMAGES: Record<string, any> = {
  online: require('../../assets/tier-online.jpg'),
  tdh: require('../../assets/tier-tdh.jpg'),
  marquee: require('../../assets/tier-marquee.jpg'),
  business: require('../../assets/tier-business.jpg'),
};

const TIERS = [
  {
    name: 'online',
    label: 'Online Community',
    monthlyPrice: 10,
    yearlyPrice: 100,
    color: COLORS.tierOnline,
    features: [
      'Online Community Access',
      'Online Curriculum',
      'Concierge Service Discount',
      '25% Discount on TDH Events',
      '50% Discount on Marquee Events',
    ],
  },
  {
    name: 'tdh',
    label: 'The District House',
    monthlyPrice: 25,
    yearlyPrice: 250,
    color: COLORS.tierTDH,
    features: [
      'All Online perks',
      'TDH Events Included',
      '6 Guest Tickets/year',
      '50% Discount on Marquee Events',
      'Member discounts',
    ],
  },
  {
    name: 'marquee',
    label: 'Marquee',
    monthlyPrice: 50,
    yearlyPrice: 500,
    color: COLORS.tierMarquee,
    features: [
      'All TDH perks',
      'Marquee Events Included',
      '8 Guest Tickets/year',
      '4 Marquee Guest Tickets/year',
      '10% Sponsorship Discount',
    ],
  },
  {
    name: 'business',
    label: 'Business',
    monthlyPrice: 100,
    yearlyPrice: 1000,
    color: COLORS.tierBusiness,
    features: [
      'All Marquee perks',
      '12 Guest Tickets/year',
      '3 Event Representatives',
      'Featured Posts',
      '30% Sponsorship Discount',
    ],
  },
];

export default function MembershipsScreen({ navigation }: any) {
  const { user } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const { data: member } = useQuery({
    queryKey: ['my-membership'],
    queryFn: async () => {
      if (!user) return null;
      const members = await base44.entities.Member.filter({ created_by: user.email });
      return members[0] || null;
    },
    enabled: !!user,
  });

  const handleSubscribe = (tier: typeof TIERS[0]) => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    const price = billingCycle === 'monthly' ? tier.monthlyPrice : tier.yearlyPrice;
    navigation.navigate('Checkout', {
      type: 'membership',
      tier: tier.name,
      cycle: billingCycle,
      planName: tier.label,
      amount: price,
    });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Memberships" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.md, textAlign: 'center' }}>
        Join the D216 community and unlock exclusive perks
      </Text>

      {/* Billing toggle */}
      <View style={{ flexDirection: 'row', alignSelf: 'center', backgroundColor: COLORS.cardBg, borderRadius: RADIUS.full, padding: 3, marginBottom: SPACING.xl, borderWidth: 1, borderColor: COLORS.cardBorder }}>
        {(['monthly', 'yearly'] as const).map((c) => (
          <TouchableOpacity
            key={c}
            onPress={() => setBillingCycle(c)}
            style={{
              paddingHorizontal: SPACING.xl,
              paddingVertical: SPACING.sm,
              borderRadius: RADIUS.full,
              backgroundColor: billingCycle === c ? COLORS.primary : 'transparent',
            }}
          >
            <Text style={{ color: billingCycle === c ? COLORS.white : COLORS.textSecondary, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' }}>
              {c}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {member && (
        <Card variant="highlighted" style={{ marginBottom: SPACING.xl, padding: SPACING.lg }}>
          <Text style={{ color: COLORS.primary, fontSize: 11, fontWeight: '600', marginBottom: SPACING.xs, textTransform: 'uppercase', letterSpacing: 0.5 }}>Your Membership</Text>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', textTransform: 'capitalize' }}>
            {member.membership_tier || 'No active plan'}
          </Text>
          {member.guests_remaining != null && (
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: SPACING.sm }}>
              Guest passes remaining: {member.guests_remaining}
            </Text>
          )}
        </Card>
      )}

      {TIERS.map((tier) => {
        const isCurrent = member?.membership_tier === tier.name;
        const price = billingCycle === 'monthly' ? tier.monthlyPrice : tier.yearlyPrice;
        const tierImg = TIER_IMAGES[tier.name];
        return (
          <View
            key={tier.name}
            style={{
              marginBottom: SPACING.lg,
              borderRadius: RADIUS.xl,
              overflow: 'hidden',
              borderWidth: isCurrent ? 2 : 1,
              borderColor: isCurrent ? tier.color : tier.color + '40',
              backgroundColor: COLORS.cardBg,
            }}
          >
            {/* Tier header image */}
            {tierImg && (
              <ImageBackground
                source={tierImg}
                style={{ height: 120 }}
                imageStyle={{ resizeMode: 'cover' }}
              >
                <LinearGradient
                  colors={['transparent', 'rgba(13,6,40,0.95)']}
                  style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
                >
                  <Text style={{ color: tier.color, fontSize: 18, fontWeight: 'bold' }}>{tier.label}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 2 }}>
                    <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: '700' }}>${price}</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11, marginLeft: 3 }}>/{billingCycle === 'monthly' ? 'mo' : 'yr'}</Text>
                  </View>
                </LinearGradient>
              </ImageBackground>
            )}

            <View style={{ padding: SPACING.lg }}>
            {tier.features.map((feature, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Icon name="check" size={13} color={tier.color} style={{ marginRight: SPACING.sm }} />
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{feature}</Text>
              </View>
            ))}

            {isCurrent ? (
              <Badge color={tier.color} style={{ marginTop: SPACING.md, alignSelf: 'flex-start' }}>
                Current Plan
              </Badge>
            ) : (
              <Button
                title={`Subscribe · $${price}/${billingCycle === 'monthly' ? 'mo' : 'yr'}`}
                variant="outline"
                onPress={() => handleSubscribe(tier)}
                style={{ marginTop: SPACING.md }}
              />
            )}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
