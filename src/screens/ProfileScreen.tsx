import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Linking, RefreshControl, ActivityIndicator } from 'react-native';
import { useAuth } from '../lib/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { TabBar, EmptyState } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function ProfileScreen({ navigation }: any) {
  const { user, isAuthenticated, isLoadingAuth, logout, login, signUp, signInWithGoogle, sendMagicLink, resetPassword } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [signUpName, setSignUpName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // Combine local + global loading state
  const loading = authLoading || isLoadingAuth;

  const { data: member, refetch: refetchMember, isRefetching } = useQuery({
    queryKey: ['my-member', user?.email],
    queryFn: async () => { const { data, error } = await supabase.from('members').select('*').eq('created_by', user?.email ?? '').limit(1); if (error) throw error; return data?.[0] || null; },
    enabled: !!user?.email,
    select: (data: any[]) => data[0] || null,
  });

  const { data: orders = [], refetch: refetchOrders } = useQuery({
    queryKey: ['my-orders', user?.email],
    queryFn: async () => { const { data, error } = await supabase.from('orders').select('*').eq('user_email', user?.email ?? ''); if (error) throw error; return data ?? []; },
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
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100, justifyContent: 'center' }}
      >
        {/* Loading overlay when profile is being fetched after sign-in */}
        {isLoadingAuth && (
          <View style={{
            alignItems: 'center', marginBottom: SPACING.lg,
            padding: SPACING.lg, backgroundColor: COLORS.cardBg, borderRadius: RADIUS.md,
          }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{ color: COLORS.white, marginTop: SPACING.md, fontSize: 15 }}>
              Signing you in...
            </Text>
          </View>
        )}

        <View style={{ alignItems: 'center', marginBottom: SPACING.xl }}>
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold' }}>
            {isSignUp ? 'Create Account' : 'Sign In'}
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginTop: SPACING.sm, textAlign: 'center' }}>
            {isSignUp ? 'Join District 216' : 'Sign in to your D216 account'}
          </Text>
        </View>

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
            marginBottom: SPACING.md, opacity: loading ? 0.6 : 1,
          }}
          onPress={handleGoogle}
          disabled={loading}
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
          title={loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
          onPress={handleAuth}
          fullWidth
          size="lg"
          disabled={loading}
        />

        {/* Magic link option */}
        {!isSignUp && (
          <TouchableOpacity
            style={{
              marginTop: SPACING.md, alignItems: 'center', paddingVertical: SPACING.sm,
              borderWidth: 1, borderColor: COLORS.cardBorder, borderRadius: RADIUS.md,
            }}
            onPress={handleMagicLink}
            disabled={loading}
          >
            <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
              <Icon name="mail" size={13} color={COLORS.textSecondary} /> Send me a magic link instead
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
          onPress={() => navigation.navigate('Admin')}
        >
          <Text style={{ color: COLORS.primary, fontSize: 14 }}>Admin Panel <Icon name="forward" size={12} color={COLORS.primary} /></Text>
        </TouchableOpacity>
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
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetchMember(); refetchOrders(); }} tintColor={COLORS.primary} />}
    >
      <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold', marginBottom: SPACING.lg }}>
        Profile
      </Text>

      {/* User Info Card */}
      <Card variant="highlighted" style={{ marginBottom: SPACING.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold' }}>
              {user?.full_name || 'User'}
            </Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginTop: SPACING.xs }}>
              {user?.email}
            </Text>
            {member?.membership_tier && (
              <Badge color={tierColors[member.membership_tier] || COLORS.primary} style={{ marginTop: SPACING.md }}>
                {tierLabels[member.membership_tier] || member.membership_tier} Member
              </Badge>
            )}
          </View>
          {user?.role === 'admin' && <Badge color={COLORS.warning}>Admin</Badge>}
        </View>
      </Card>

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
                onPress={() => navigation.navigate('MainTabs', { screen: 'Dashboard' })}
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
    </ScrollView>
  );
}
