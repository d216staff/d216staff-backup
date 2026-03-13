import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Linking, RefreshControl, ImageBackground, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../lib/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { TabBar, EmptyState } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const HERO_IMG = require('../../assets/hero-event-3.jpg');
const LOGO_ICON = require('../../assets/logo-icon.png');
const COMMUNITY_IMG = require('../../assets/community-event.png');

export default function ProfileScreen({ navigation }: any) {
  const { user, isAuthenticated, logout, login, signUp, signInWithGoogle, sendMagicLink, resetPassword } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [signUpName, setSignUpName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const { data: member, refetch: refetchMember, isRefetching } = useQuery({
    queryKey: ['my-member', user?.email],
    queryFn: () => base44.entities.Member.filter({ created_by: user?.email }),
    enabled: !!user?.email,
    select: (data: any[]) => data[0] || null,
  });

  const { data: orders = [], refetch: refetchOrders } = useQuery({
    queryKey: ['my-orders', user?.email],
    queryFn: () => base44.entities.Order.filter({ user_email: user?.email }),
    enabled: !!user?.email,
  });

  if (!isAuthenticated) {
    const handleAuth = async () => {
      if (!loginEmail.trim() || !loginPassword.trim()) {
        Alert.alert('Error', 'Please enter email and password');
        return;
      }
      setAuthLoading(true);
      setAuthMessage(null);
      try {
        if (isSignUp) {
          await signUp(loginEmail.trim(), loginPassword.trim(), signUpName.trim());
        } else {
          await login(loginEmail.trim(), loginPassword.trim());
        }
      } catch (err: any) {
        Alert.alert('Error', err?.message || 'Authentication failed');
      } finally {
        setAuthLoading(false);
      }
    };

    const handleGoogle = async () => {
      setAuthLoading(true);
      setAuthMessage(null);
      try {
        await signInWithGoogle();
      } catch (err: any) {
        Alert.alert('Error', err?.message || 'Google sign in failed');
      } finally {
        setAuthLoading(false);
      }
    };

    const handleMagicLink = async () => {
      if (!loginEmail.trim()) {
        Alert.alert('Enter Email', 'Type your email above, then tap Magic Link');
        return;
      }
      setAuthLoading(true);
      setAuthMessage(null);
      try {
        await sendMagicLink(loginEmail.trim());
        setAuthMessage('Check your email for a sign-in link!');
      } catch (err: any) {
        Alert.alert('Error', err?.message || 'Failed to send magic link');
      } finally {
        setAuthLoading(false);
      }
    };

    const handleForgotPassword = async () => {
      if (!loginEmail.trim()) {
        Alert.alert('Enter Email', 'Type your email above, then tap Forgot Password');
        return;
      }
      setAuthLoading(true);
      setAuthMessage(null);
      try {
        await resetPassword(loginEmail.trim());
        setAuthMessage('Check your email for a password reset link!');
      } catch (err: any) {
        Alert.alert('Error', err?.message || 'Failed to send reset email');
      } finally {
        setAuthLoading(false);
      }
    };

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: COLORS.background }}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Hero Login Banner */}
        <ImageBackground source={HERO_IMG} style={{ height: 220 }} imageStyle={{ resizeMode: 'cover' }}>
          <LinearGradient
            colors={['rgba(13,6,40,0.2)', 'rgba(50,16,252,0.35)', 'rgba(32,18,77,1)']}
            style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: SPACING.lg }}
          >
            <Image source={LOGO_ICON} style={{ width: 56, height: 56, marginBottom: SPACING.sm }} resizeMode="contain" />
            <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: '800', letterSpacing: 1 }}>
              {isSignUp ? 'Join District 216' : 'Welcome Back'}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, marginTop: 4 }}>
              {isSignUp ? 'Your psychedelic social club awaits' : 'Sign in to your D216 account'}
            </Text>
          </LinearGradient>
        </ImageBackground>

        <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg }}>

        {/* Success / info message */}
        {authMessage && (
          <View style={{
            backgroundColor: COLORS.success + '20', borderWidth: 1, borderColor: COLORS.success + '40',
            borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md,
          }}>
            <Text style={{ color: COLORS.success, fontSize: 13, textAlign: 'center' }}>{authMessage}</Text>
          </View>
        )}

        {/* Google Sign-In */}
        <TouchableOpacity
          style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
            backgroundColor: '#fff', borderRadius: RADIUS.md, paddingVertical: 14, gap: 10,
            marginBottom: SPACING.md, opacity: authLoading ? 0.6 : 1,
          }}
          onPress={handleGoogle}
          disabled={authLoading}
        >
          <Text style={{ fontSize: 18 }}>G</Text>
          <Text style={{ color: '#333', fontSize: 15, fontWeight: '600' }}>Continue with Google</Text>
        </TouchableOpacity>

        {/* Divider */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
          <View style={{ flex: 1, height: 1, backgroundColor: COLORS.cardBorder }} />
          <Text style={{ color: COLORS.textMuted, marginHorizontal: SPACING.md, fontSize: 12 }}>or</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: COLORS.cardBorder }} />
        </View>

        {isSignUp && (
          <Input
            label="Full Name"
            value={signUpName}
            onChangeText={setSignUpName}
            placeholder="Your full name"
            containerStyle={{ marginBottom: SPACING.md }}
          />
        )}

        <Input
          label="Email"
          value={loginEmail}
          onChangeText={setLoginEmail}
          placeholder="your@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          containerStyle={{ marginBottom: SPACING.md }}
        />

        <Input
          label="Password"
          value={loginPassword}
          onChangeText={setLoginPassword}
          placeholder="Your password"
          secureTextEntry
          containerStyle={{ marginBottom: SPACING.sm }}
        />

        {/* Forgot password */}
        {!isSignUp && (
          <TouchableOpacity
            style={{ alignItems: 'flex-end', marginBottom: SPACING.lg }}
            onPress={handleForgotPassword}
          >
            <Text style={{ color: COLORS.primary, fontSize: 13 }}>Forgot password?</Text>
          </TouchableOpacity>
        )}

        <Button
          title={authLoading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
          onPress={handleAuth}
          fullWidth
          size="lg"
          disabled={authLoading}
        />

        {/* Magic link option */}
        {!isSignUp && (
          <TouchableOpacity
            style={{
              marginTop: SPACING.md, alignItems: 'center', paddingVertical: SPACING.sm,
              borderWidth: 1, borderColor: COLORS.cardBorder, borderRadius: RADIUS.md,
            }}
            onPress={handleMagicLink}
            disabled={authLoading}
          >
            <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
              <Icon name="email" size={13} color={COLORS.textSecondary} /> Send me a magic link instead
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={{ marginTop: SPACING.lg, alignItems: 'center' }}
          onPress={() => { setIsSignUp(!isSignUp); setAuthMessage(null); }}
        >
          <Text style={{ color: COLORS.primary, fontSize: 14 }}>
            {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ marginTop: SPACING.xl, alignItems: 'center' }}
          onPress={() => navigation.navigate('Memberships')}
        >
          <Text style={{ color: COLORS.primary, fontSize: 14 }}>Become a Member <Icon name="forward" size={12} color={COLORS.primary} /></Text>
        </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  const tierColors: Record<string, string> = {
    online: COLORS.tierOnline,
    tdh: COLORS.tierTDH,
    marquee: COLORS.tierMarquee,
    business: COLORS.tierBusiness,
  };

  const tierLabels: Record<string, string> = {
    online: 'Online',
    tdh: 'The District House',
    marquee: 'Marquee',
    business: 'Business',
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetchMember(); refetchOrders(); }} tintColor={COLORS.primary} />}
    >
      {/* Profile Hero */}
      <ImageBackground source={COMMUNITY_IMG} style={{ height: 160 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.2)', 'rgba(168,85,247,0.3)', 'rgba(32,18,77,1)']}
          style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: '800' }}>
                {user?.full_name || 'User'}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, marginTop: 2 }}>
                {user?.email}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {member?.membership_tier && (
                <Badge color={tierColors[member.membership_tier] || COLORS.primary}>
                  {tierLabels[member.membership_tier] || member.membership_tier}
                </Badge>
              )}
              {user?.role === 'admin' && <Badge color={COLORS.warning}>Admin</Badge>}
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>

      <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.md }}>

      {/* Member Stats */}
      {member && (
        <View style={{ flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.lg }}>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Guests Remaining</Text>
            <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: 'bold' }}>
              {member.guests_remaining || 0}
            </Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
              of {member.annual_guest_allowance || 0}
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Orders</Text>
            <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: 'bold' }}>
              {orders.length}
            </Text>
          </Card>
        </View>
      )}

      <TabBar
        tabs={[
          { key: 'dashboard', label: 'Dashboard' },
          { key: 'orders', label: 'Orders', count: orders.length },
          { key: 'settings', label: 'Settings' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'dashboard' && (
        <View>
          {/* Admin Quick Access */}
          {user?.role === 'admin' && (
            <View style={{ marginBottom: SPACING.lg }}>
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.md }}>
                Staff Access
              </Text>
              <Button
                title="Open Staff Dashboard"
                onPress={() => navigation.navigate('StaffDashboard')}
                fullWidth
                style={{ marginBottom: SPACING.sm }}
              />
              <Button
                title="Admin Dashboard"
                onPress={() => navigation.navigate('Admin')}
                variant="outline"
                fullWidth
              />
            </View>
          )}

          {member?.joined_date && (
            <Card style={{ marginBottom: SPACING.md }}>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Member Since</Text>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }}>
                {format(new Date(member.joined_date), 'MMMM d, yyyy')}
              </Text>
            </Card>
          )}
        </View>
      )}

      {activeTab === 'orders' && (
        <View>
          {orders.length === 0 ? (
            <EmptyState title="No orders yet" subtitle="Your order history will appear here" />
          ) : (
            orders.map((order: any) => (
              <Card key={order.id} style={{ marginBottom: SPACING.md }}>
                <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600' }}>Order #{order.id}</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }}>
                  {order.created_date ? format(new Date(order.created_date), 'MMM d, yyyy') : ''}
                </Text>
                {order.total && (
                  <Text style={{ color: COLORS.primary, fontSize: 16, fontWeight: 'bold', marginTop: SPACING.sm }}>
                    ${order.total}
                  </Text>
                )}
              </Card>
            ))
          )}
        </View>
      )}

      {activeTab === 'settings' && (
        <View>
          <Button
            title="Sign Out"
            onPress={() => {
              Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
              ]);
            }}
            variant="danger"
            fullWidth
          />
        </View>
      )}
      </View>
    </ScrollView>
  );
}
