import React from 'react';
import { View, Text, ScrollView, ImageBackground, Linking, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const HERO_IMG = require('../../assets/hero-event-2.jpg');
const COMMUNITY_IMG = require('../../assets/community-event.png');
const LOGO_ICON = require('../../assets/logo-icon.png');

const SERVICES = [
  { icon: 'heart', title: 'Psychedelic Wellness', desc: 'Curated connections to vetted practitioners, therapists, and retreat facilitators', color: '#22c55e' },
  { icon: 'star', title: 'Membership Guidance', desc: 'Personalized help choosing the right tier and getting the most from your membership', color: '#f59e0b' },
  { icon: 'ticket', title: 'Event Concierge', desc: 'VIP coordination, group bookings, and private event inquiries', color: '#3b82f6' },
  { icon: 'people', title: 'Community Introductions', desc: 'Warm introductions to fellow members, speakers, and thought leaders', color: '#a855f7' },
  { icon: 'book', title: 'Resource Library', desc: 'Access curated guides, research, and educational materials', color: '#06b6d4' },
  { icon: 'location', title: 'Local Recommendations', desc: 'Santa Barbara dining, wellness, and consciousness-friendly spots', color: '#ec4899' },
];

export default function ConciergeScreen({ navigation }: any) {
  const { user } = useAuth();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Hero */}
      <ImageBackground source={HERO_IMG} style={{ height: 200 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.3)', 'rgba(168,85,247,0.4)', 'rgba(32,18,77,1)']}
          style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: SPACING.lg }}
        >
          <Image source={LOGO_ICON} style={{ width: 42, height: 42, marginBottom: 8 }} resizeMode="contain" />
          <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: '800', letterSpacing: 1 }}>D216 Concierge</Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>Your personal guide to the D216 experience</Text>
        </LinearGradient>
      </ImageBackground>

      <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.md }}>
        <HeaderBack title="" onBack={() => navigation.goBack()} />

        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '700', marginBottom: SPACING.sm }}>
          How can we help?
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.lg, lineHeight: 19 }}>
          As a D216 member, you have access to our personal concierge service —
          curated connections, recommendations, and support for your psychedelic wellness journey.
        </Text>

        {/* Service cards in a grid */}
        {SERVICES.map((item, i) => (
          <View key={i} style={{
            marginBottom: SPACING.md,
            borderRadius: RADIUS.xl,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: item.color + '30',
            ...SHADOWS.sm,
          }}>
            <LinearGradient
              colors={[item.color + '15', COLORS.cardBg]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flexDirection: 'row', alignItems: 'center', padding: SPACING.lg }}
            >
              <View style={{
                width: 44, height: 44, borderRadius: 12,
                backgroundColor: item.color + '20', alignItems: 'center', justifyContent: 'center',
                marginRight: SPACING.md,
              }}>
                <Icon name={item.icon} size={22} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 15, marginBottom: 2 }}>{item.title}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 }}>{item.desc}</Text>
              </View>
            </LinearGradient>
          </View>
        ))}

        {/* Community image */}
        <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', marginTop: SPACING.sm, marginBottom: SPACING.lg }}>
          <ImageBackground source={COMMUNITY_IMG} style={{ height: 140 }} imageStyle={{ resizeMode: 'cover' }}>
            <LinearGradient
              colors={['transparent', 'rgba(13,6,40,0.9)']}
              style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
            >
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700' }}>Your Psychedelic Social Club</Text>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>For Thinkers, Creators & Trailblazers</Text>
            </LinearGradient>
          </ImageBackground>
        </View>

        <Card style={{ padding: SPACING.lg, alignItems: 'center' }}>
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700', marginBottom: SPACING.sm }}>
            Get in Touch
          </Text>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.lg, fontSize: 13, lineHeight: 19 }}>
            Reach out for personalized assistance, event coordination, or wellness guidance
          </Text>
          <Button
            title="Email Concierge"
            onPress={() => Linking.openURL('mailto:concierge@district216.com')}
            fullWidth
            style={{ marginBottom: SPACING.sm }}
          />
          <Button
            title="Call (805) 380-5216"
            variant="outline"
            onPress={() => Linking.openURL('tel:+18053805216')}
            fullWidth
          />
        </Card>
      </View>
    </ScrollView>
  );
}
