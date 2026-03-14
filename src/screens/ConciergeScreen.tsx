import React from 'react';
import { View, Text, ScrollView, Linking } from 'react-native';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function ConciergeScreen({ navigation }: any) {
  const { user } = useAuth();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Concierge" onBack={() => navigation.goBack()} />

      <Card variant="purple" style={{ marginBottom: SPACING.xl, padding: SPACING.xl, alignItems: 'center' }}>
        <Icon name="sparkles" size={56} color={COLORS.secondary} style={{ marginBottom: SPACING.md }} />
        <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: 'bold', marginBottom: SPACING.sm }}>
          D216 Concierge
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center' }}>
          Your personal guide to the D216 experience
        </Text>
      </Card>

      <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>
          How can we help?
        </Text>
        {[
          { icon: 'ticket', title: 'Event Info', desc: 'Get details about upcoming events' },
          { icon: 'person', title: 'Membership Help', desc: 'Questions about your membership tier' },
          { icon: 'handshake', title: 'Volunteering', desc: 'Learn about volunteer opportunities' },
          { icon: 'location', title: 'Venue Info', desc: 'Directions and venue details' },
          { icon: 'cart', title: 'Shop Support', desc: 'Order inquiries and merchandise' },
        ].map((item, i) => (
          <Card key={i} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name={item.icon} size={28} color={COLORS.secondary} style={{ marginRight: SPACING.md }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontWeight: '600' }}>{item.title}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{item.desc}</Text>
              </View>
            </View>
          </Card>
        ))}
      </Card>

      <Card style={{ padding: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>Need Help?</Text>
        <Text style={{ color: COLORS.textSecondary, marginBottom: SPACING.lg }}>
          Contact us directly for any questions or concerns
        </Text>
        <Button
          title="Contact Support"
          onPress={() => Linking.openURL('mailto:support@district216.com')}
        />
      </Card>
    </ScrollView>
  );
}
