import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Linking, RefreshControl } from 'react-native';
import { useAuth } from '../lib/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { TabBar, EmptyState } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function ProfileScreen({ navigation }: any) {
  const { user, isAuthenticated, logout, login, signUp } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [signUpName, setSignUpName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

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

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: COLORS.background }}
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100, justifyContent: 'center' }}
      >
        <View style={{ alignItems: 'center', marginBottom: SPACING.xxxl }}>
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold' }}>
            {isSignUp ? 'Create Account' : 'Sign In'}
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginTop: SPACING.sm, textAlign: 'center' }}>
            {isSignUp ? 'Join District 216' : 'Sign in to your D216 account'}
          </Text>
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
          containerStyle={{ marginBottom: SPACING.lg }}
        />

        <Button
          title={authLoading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
          onPress={handleAuth}
          fullWidth
          size="lg"
          disabled={authLoading}
        />

        <TouchableOpacity
          style={{ marginTop: SPACING.lg, alignItems: 'center' }}
          onPress={() => setIsSignUp(!isSignUp)}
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
    </ScrollView>
  );
}
