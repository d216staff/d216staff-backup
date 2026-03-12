import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, SearchBar, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function ShopScreen({ navigation }: any) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => base44.entities.Order.list('-created_date', 100),
    enabled: !!user,
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Shop" onBack={() => navigation.goBack()} />

      <Card variant="purple" style={{ marginBottom: SPACING.xl, padding: SPACING.xl, alignItems: 'center' }}>
        <Icon name="cart" size={48} color={COLORS.secondary} style={{ marginBottom: SPACING.md }} />
        <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: SPACING.sm }}>D216 Shop</Text>
        <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.lg }}>
          Browse merchandise, tickets, and exclusive items
        </Text>
        <Button
          title="Visit Online Shop"
          onPress={() => Linking.openURL('https://app.district216.com/shop')}
        />
      </Card>

      {/* Order History */}
      {user && (
        <>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
            Order History
          </Text>
          {isLoading ? (
            <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
              <Text style={{ color: COLORS.textSecondary }}>Loading orders...</Text>
            </Card>
          ) : orders.length === 0 ? (
            <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
              <Icon name="cube" size={48} color={COLORS.textSecondary} style={{ marginBottom: SPACING.md }} />
              <Text style={{ color: COLORS.white, fontSize: 16 }}>No orders yet</Text>
            </Card>
          ) : (
            orders.map((order: any) => (
              <Card key={order.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.white, fontWeight: '600' }}>Order #{order.id?.slice(-6)}</Text>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                      {order.items?.length || 0} item(s)
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    {order.total && (
                      <Text style={{ color: COLORS.white, fontWeight: '600' }}>${order.total}</Text>
                    )}
                    <Badge color={order.status === 'completed' ? COLORS.success : COLORS.warning}>
                      {order.status || 'pending'}
                    </Badge>
                  </View>
                </View>
              </Card>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}
