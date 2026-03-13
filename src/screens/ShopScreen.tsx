import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, RefreshControl, Alert, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const HERO_IMG = require('../../assets/hero-event-1.jpg');

export default function ShopScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'shop' | 'orders'>('shop');

  // Products from DB
  const { data: products = [], isLoading: productsLoading, isRefetching } = useQuery({
    queryKey: ['products'],
    queryFn: () => base44.entities.Product.list('name', 100),
  });

  // Cart items
  const { data: cartItems = [] } = useQuery({
    queryKey: ['cart-items'],
    queryFn: () => user ? base44.entities.CartItem.filter({ user_email: user.email }) : [],
    enabled: !!user,
  });

  // Orders
  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => base44.entities.Order.list('-created_date', 50),
    enabled: !!user,
  });

  // Add to cart
  const addToCart = useMutation({
    mutationFn: async (product: any) => {
      if (!user) throw new Error('Sign in first');
      // Check if already in cart
      const existing = cartItems.find((c: any) => c.product_id === product.id);
      if (existing) {
        return base44.entities.CartItem.update(existing.id, { quantity: (existing.quantity || 1) + 1 });
      }
      return base44.entities.CartItem.create({
        user_email: user.email,
        product_id: product.id,
        product_name: product.name,
        product_price: product.price,
        quantity: 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart-items'] });
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  // Remove from cart
  const removeFromCart = useMutation({
    mutationFn: (itemId: string) => base44.entities.CartItem.delete(itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart-items'] }),
  });

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['cart-items'] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
  }, [queryClient]);

  const cartTotal = cartItems.reduce((s: number, i: any) => s + ((i.product_price || 0) * (i.quantity || 1)), 0);
  const cartCount = cartItems.reduce((s: number, i: any) => s + (i.quantity || 1), 0);

  const handleCheckout = () => {
    if (!user) { navigation.navigate('Login'); return; }
    if (cartItems.length === 0) { Alert.alert('Cart Empty', 'Add items to your cart first.'); return; }
    navigation.navigate('Checkout', {
      type: 'shop',
      items: cartItems.map((ci: any) => ({
        id: ci.product_id,
        name: ci.product_name,
        price: ci.product_price,
        quantity: ci.quantity || 1,
      })),
      amount: cartTotal,
    });
  };

  if (productsLoading) return <LoadingScreen message="Loading shop..." />;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Hero Banner */}
      <ImageBackground source={HERO_IMG} style={{ height: 160 }} imageStyle={{ resizeMode: 'cover' }}>
        <LinearGradient
          colors={['rgba(13,6,40,0.2)', 'rgba(50,16,252,0.3)', 'rgba(32,18,77,1)']}
          style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Icon name="bag" size={22} color={COLORS.primary} />
            <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: '800' }}>D216 Shop</Text>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12 }}>Merch, gear & exclusive drops</Text>
        </LinearGradient>
      </ImageBackground>

      <ScrollView
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} tintColor={COLORS.primary} />}
      >
        <HeaderBack title="" onBack={() => navigation.goBack()} />

        {/* Tabs */}
        <View style={{ flexDirection: 'row', marginBottom: SPACING.lg, backgroundColor: COLORS.cardBg, borderRadius: RADIUS.full, padding: 3, borderWidth: 1, borderColor: COLORS.cardBorder }}>
          {(['shop', 'orders'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={{
                flex: 1,
                paddingVertical: SPACING.sm,
                borderRadius: RADIUS.full,
                backgroundColor: tab === t ? COLORS.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{ color: tab === t ? COLORS.white : COLORS.textSecondary, fontSize: 13, fontWeight: '600', textTransform: 'capitalize' }}>
                {t === 'orders' ? 'My Orders' : 'Browse'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'shop' ? (
          <>
            {/* Product Grid */}
            {products.length === 0 ? (
              <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
                <Icon name="bag" size={40} color={COLORS.textMuted} />
                <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600', marginTop: SPACING.md }}>Shop Coming Soon</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', marginTop: SPACING.xs }}>
                  Merchandise and exclusive items will be available here.
                </Text>
              </Card>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md }}>
                {products.map((product: any) => (
                  <View key={product.id} style={{ width: '47%' }}>
                    <Card style={{ padding: 0, overflow: 'hidden' }}>
                      {product.image_url ? (
                        <Image source={{ uri: product.image_url }} style={{ width: '100%', height: 120, borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg }} />
                      ) : (
                        <View style={{ height: 80, backgroundColor: COLORS.primary + '15', alignItems: 'center', justifyContent: 'center' }}>
                          <Icon name="cube" size={28} color={COLORS.primary + '50'} />
                        </View>
                      )}
                      <View style={{ padding: SPACING.sm }}>
                        <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: '600', marginBottom: 3 }} numberOfLines={2}>
                          {product.name}
                        </Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ color: COLORS.secondary, fontSize: 14, fontWeight: '700' }}>
                            ${(product.price || 0).toFixed(2)}
                          </Text>
                          <TouchableOpacity
                            onPress={() => addToCart.mutate(product)}
                            style={{
                              backgroundColor: COLORS.primary,
                              borderRadius: RADIUS.md,
                              paddingHorizontal: SPACING.sm,
                              paddingVertical: 4,
                            }}
                          >
                            <Text style={{ color: COLORS.white, fontSize: 10, fontWeight: '600' }}>+ Add</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </Card>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          <>
            {/* Order History */}
            {ordersLoading ? (
              <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Loading orders...</Text>
              </Card>
            ) : orders.length === 0 ? (
              <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
                <Icon name="cube" size={40} color={COLORS.textMuted} />
                <Text style={{ color: COLORS.white, fontSize: 15, marginTop: SPACING.md }}>No orders yet</Text>
              </Card>
            ) : (
              orders.map((order: any) => (
                <Card key={order.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 13 }}>
                        {order.order_number || `#${order.id?.slice(-6)}`}
                      </Text>
                      <Text style={{ color: COLORS.textSecondary, fontSize: 11, marginTop: 2 }}>
                        {order.items?.length || 0} item(s)
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      {order.total != null && (
                        <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 13 }}>${order.total.toFixed(2)}</Text>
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

      {/* Floating Cart Bar */}
      {tab === 'shop' && cartCount > 0 && (
        <View style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          backgroundColor: COLORS.backgroundLight,
          borderTopWidth: 1, borderTopColor: COLORS.cardBorder,
          padding: SPACING.lg,
          flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
        }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700' }}>
              {cartCount} item{cartCount !== 1 ? 's' : ''} · ${cartTotal.toFixed(2)}
            </Text>
            <TouchableOpacity onPress={() => {
              Alert.alert('Clear Cart?', 'Remove all items from your cart?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: () => {
                  cartItems.forEach((ci: any) => removeFromCart.mutate(ci.id));
                }},
              ]);
            }}>
              <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>Tap to clear</Text>
            </TouchableOpacity>
          </View>
          <Button title="Checkout" onPress={handleCheckout} size="sm" />
        </View>
      )}
    </View>
  );
}
