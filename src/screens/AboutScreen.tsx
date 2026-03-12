import React from 'react';
import { View, Text, ScrollView, Image, Linking } from 'react-native';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function AboutScreen({ navigation }: any) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="About D216" onBack={() => navigation.goBack()} />

      <Card variant="purple" style={{ marginBottom: SPACING.xl, alignItems: 'center', padding: SPACING.xl }}>
        <Text style={{ color: COLORS.white, fontSize: 32, fontWeight: 'bold', marginBottom: SPACING.sm }}>
          District 216
        </Text>
        <Text style={{ color: COLORS.secondary, fontSize: 16, textAlign: 'center' }}>
          Chicago's Premier Underground Community
        </Text>
      </Card>

      <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>Our Mission</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, lineHeight: 22 }}>
          District 216 is a vibrant community hub in Chicago, dedicated to fostering creativity, 
          connection, and cultural experiences. We host regular events, workshops, and social 
          gatherings that bring together diverse voices and perspectives.
        </Text>
      </Card>

      <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>What We Do</Text>
        {[
          { icon: 'music', text: 'Live music and performance events' },
          { icon: 'palette', text: 'Art exhibitions and gallery shows' },
          { icon: 'book', text: 'Workshops and educational programs' },
          { icon: 'handshake', text: 'Community meetups and networking' },
          { icon: 'sparkles', text: 'Marquee events and festivals' },
        ].map((item, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
            <Icon name={item.icon} size={20} color={COLORS.secondary} style={{ marginRight: SPACING.md }} />
            <Text style={{ color: COLORS.textSecondary, fontSize: 14, flex: 1 }}>{item.text}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>Membership Tiers</Text>
        {[
          { tier: 'INITIATE', desc: 'Entry-level membership with basic access', color: COLORS.blue },
          { tier: 'ACOLYTE', desc: 'Enhanced access with guest passes', color: COLORS.purple },
          { tier: 'ADEPT', desc: 'Premium membership with full benefits', color: COLORS.primary },
          { tier: 'ARCHON', desc: 'Elite membership with VIP privileges', color: COLORS.warning },
        ].map((item) => (
          <View key={item.tier} style={{
            backgroundColor: item.color + '20',
            borderWidth: 1,
            borderColor: item.color + '50',
            borderRadius: 12,
            padding: SPACING.md,
            marginBottom: SPACING.sm,
          }}>
            <Text style={{ color: item.color, fontSize: 16, fontWeight: 'bold' }}>{item.tier}</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 2 }}>{item.desc}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ padding: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>Connect With Us</Text>
        <Button
          title="Visit Our Website"
          variant="outline"
          onPress={() => Linking.openURL('https://app.district216.com')}
          style={{ marginBottom: SPACING.sm }}
        />
      </Card>
    </ScrollView>
  );
}
