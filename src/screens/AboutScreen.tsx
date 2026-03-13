import React from 'react';
import { View, Text, ScrollView, Image, ImageBackground, Linking, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const HERO_IMG = require('../../assets/hero-event-2.jpg');
const COMMUNITY_IMG = require('../../assets/community-event.png');
const LOGO_ICON = require('../../assets/logo-icon.png');
const { width: SCREEN_W } = Dimensions.get('window');

export default function AboutScreen({ navigation }: any) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      <HeaderBack title="About D216" onBack={() => navigation.goBack()} />

      {/* Hero banner */}
      <ImageBackground source={HERO_IMG} style={{ height: 200, marginBottom: SPACING.lg }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.5)', 'rgba(50,16,252,0.45)', 'rgba(13,6,40,0.9)']}
          style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: SPACING.lg }}
        >
          <Image source={LOGO_ICON} style={{ width: 48, height: 48, marginBottom: 8 }} resizeMode="contain" />
          <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: '800', letterSpacing: 1.5 }}>DISTRICT 216</Text>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '500' }}>Your Psychedelic Social Club</Text>
        </LinearGradient>
      </ImageBackground>

      <View style={{ paddingHorizontal: SPACING.lg }}>
        <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>Our Mission</Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, lineHeight: 22 }}>
            District216 is a membership-driven psychedelic social club based in Santa Barbara, CA
            for thinkers, creators & trailblazers. Centered around community, healing, learning,
            and consciousness expansion through art, music, wellness, and psychedelics.
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, lineHeight: 22, marginTop: SPACING.sm }}>
            Our mission is to cultivate lively communities of psychedelics pioneers that exchange ideas,
            explore health innovations, author new policies, and grow the ecosystem into a mindful industry.
          </Text>
        </Card>

        <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>What We Do</Text>
          {[
            { icon: 'star', text: 'Weekly District House evenings — workshops, talks, roundtables', color: COLORS.tierTDH },
            { icon: 'sparkles', text: 'Marquee events — larger conferences & special speakers', color: COLORS.tierMarquee },
            { icon: 'video', text: 'Change Your Lens video series — interviews & panels', color: '#ef4444' },
            { icon: 'chat', text: 'Online community — Circle.so forums & resources', color: '#a855f7' },
            { icon: 'book', text: 'Journal articles — in-depth features & recaps', color: '#06b6d4' },
            { icon: 'heart', text: 'Concierge service — curated psychedelic wellness connections', color: COLORS.tierOnline },
          ].map((item, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
              <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: item.color + '20', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md }}>
                <Icon name={item.icon} size={18} color={item.color} />
              </View>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, flex: 1, lineHeight: 19 }}>{item.text}</Text>
            </View>
          ))}
        </Card>

        {/* Community photo */}
        <View style={{ borderRadius: RADIUS.xl, overflow: 'hidden', marginBottom: SPACING.lg }}>
          <ImageBackground source={COMMUNITY_IMG} style={{ height: 160 }} imageStyle={{ resizeMode: 'cover' }}>
            <LinearGradient
              colors={['transparent', 'rgba(13,6,40,0.9)']}
              style={{ flex: 1, justifyContent: 'flex-end', padding: SPACING.md }}
            >
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700' }}>Find Your People</Text>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 }}>
                For thinkers, creators & trailblazers
              </Text>
            </LinearGradient>
          </ImageBackground>
        </View>

        <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>Membership Tiers</Text>
          {[
            { tier: 'Online', desc: 'Online community, curriculum, concierge discount, event discounts', color: COLORS.tierOnline },
            { tier: 'The District House', desc: 'All Online perks + TDH events included, 6 guest passes/year', color: COLORS.tierTDH },
            { tier: 'Marquee', desc: 'All TDH perks + Marquee events included, 8 guest + 4 marquee guest passes', color: COLORS.tierMarquee },
            { tier: 'Business', desc: 'All Marquee perks + 3 event reps, featured posts, 30% sponsor discount', color: COLORS.tierBusiness },
          ].map((item) => (
            <View key={item.tier} style={{
              backgroundColor: item.color + '15',
              borderWidth: 1,
              borderColor: item.color + '40',
              borderRadius: 12,
              padding: SPACING.md,
              marginBottom: SPACING.sm,
            }}>
              <Text style={{ color: item.color, fontSize: 15, fontWeight: 'bold' }}>{item.tier}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2, lineHeight: 18 }}>{item.desc}</Text>
            </View>
          ))}
          <Button
            title="Compare Plans & Subscribe"
            onPress={() => navigation.navigate('Memberships')}
            style={{ marginTop: SPACING.md }}
          />
        </Card>

        <Card style={{ marginBottom: SPACING.lg, padding: SPACING.lg, alignItems: 'center' }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>Visit Us</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Icon name="location" size={14} color={COLORS.secondary} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>216 E. Gutierrez Street</Text>
          </View>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.md }}>Santa Barbara, CA 93101</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Icon name="phone" size={14} color={COLORS.secondary} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.secondary, fontSize: 14 }}>(805) 380-5216</Text>
          </View>
          <Button
            title="Visit district216.com"
            variant="outline"
            onPress={() => Linking.openURL('https://www.district216.com')}
            style={{ marginBottom: SPACING.sm }}
          />
          <Button
            title="Read the Manifesto"
            variant="outline"
            onPress={() => Linking.openURL('https://www.district216.com/manifesto')}
          />
        </Card>

        {/* Footer */}
        <View style={{ alignItems: 'center', marginTop: SPACING.md, marginBottom: SPACING.xl }}>
          <Image source={LOGO_ICON} style={{ width: 28, height: 28, opacity: 0.3, marginBottom: 6 }} resizeMode="contain" />
          <Text style={{ color: 'rgba(255,255,255,0.25)', fontSize: 11 }}>
            © 2026 District216 · All Rights Reserved
          </Text>
          <Text style={{ color: 'rgba(114,124,255,0.35)', fontSize: 10, marginTop: 3, fontStyle: 'italic' }}>
            "The trick was to surrender to the flow"
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
