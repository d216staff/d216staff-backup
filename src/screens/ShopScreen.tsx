import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, RefreshControl, Alert, ImageBackground, Modal, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44, supabase } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const HERO_IMG = require('../../assets/hero-event-1.jpg');

const EMPTY_PRODUCT = { name: '', price: '', description: '', image_url: '', category: '', stock: '' };
const PRODUCT_CATEGORIES = ['apparel', 'accessories', 'art', 'music', 'tickets', 'other'];
const ORDER_STATUSES = ['pending', 'processing', 'completed', 'shipped', 'refunded', 'cancelled'];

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

  // ── Product CRUD (admin) ──────────────────────
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [productForm, setProductForm] = useState({ ...EMPTY_PRODUCT });
  const [uploadingImg, setUploadingImg] = useState(false);

  const saveProductMutation = useMutation({
    mutationFn: (data: any) => {
      const payload = { ...data };
      if (payload.price) payload.price = parseFloat(payload.price);
      if (payload.stock) payload.stock = parseInt(payload.stock, 10);
      if (editingProduct) return base44.entities.Product.update(editingProduct.id, payload);
      return base44.entities.Product.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setShowProductForm(false); setEditingProduct(null); setProductForm({ ...EMPTY_PRODUCT });
      Alert.alert(editingProduct ? 'Product updated!' : 'Product created!');
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const deleteProductMutation = useMutation({
    mutationFn: (id: string) => base44.entities.Product.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['products'] }); Alert.alert('Product deleted'); },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const openProductEdit = (product: any) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name || '', price: product.price ? String(product.price) : '',
      description: product.description || '', image_url: product.image_url || '',
      category: product.category || '', stock: product.stock ? String(product.stock) : '',
    });
    setShowProductForm(true);
  };

  const pickProductImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!result.canceled && result.assets[0]) {
      setUploadingImg(true);
      try {
        const asset = result.assets[0];
        const ext = asset.uri.split('.').pop() || 'jpg';
        const fileName = `products/${Date.now()}.${ext}`;
        const resp = await fetch(asset.uri);
        const blob = await resp.blob();
        await supabase.storage.from('media').upload(fileName, blob, { contentType: `image/${ext}`, upsert: true });
        const { data } = supabase.storage.from('media').getPublicUrl(fileName);
        setProductForm((f) => ({ ...f, image_url: data.publicUrl }));
      } catch (err: any) { Alert.alert('Upload failed', err.message); }
      finally { setUploadingImg(false); }
    }
  };

  const updateProductField = (key: string, val: string) => setProductForm((f) => ({ ...f, [key]: val }));

  // ── Order status update (admin) ───────────────
  const updateOrderStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => base44.entities.Order.update(id, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['orders'] }); Alert.alert('Order updated'); },
    onError: (err: any) => Alert.alert('Error', err.message),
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
            {/* Admin: Add Product */}
            {isAdmin && (
              <Button
                title="+ Add Product"
                onPress={() => { setEditingProduct(null); setProductForm({ ...EMPTY_PRODUCT }); setShowProductForm(true); }}
                style={{ marginBottom: SPACING.md }}
              />
            )}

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
                        {/* Admin edit/delete */}
                        {isAdmin && (
                          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                            <TouchableOpacity onPress={() => openProductEdit(product)}
                              style={{ flex: 1, backgroundColor: 'rgba(50,16,252,0.2)', borderRadius: 6, padding: 4, alignItems: 'center' }}>
                              <Icon name="edit" size={12} color={COLORS.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => {
                              Alert.alert('Delete Product', `Delete "${product.name}"?`, [
                                { text: 'Cancel', style: 'cancel' },
                                { text: 'Delete', style: 'destructive', onPress: () => deleteProductMutation.mutate(product.id) },
                              ]);
                            }}
                              style={{ flex: 1, backgroundColor: 'rgba(239,68,68,0.15)', borderRadius: 6, padding: 4, alignItems: 'center' }}>
                              <Icon name="trash-2" size={12} color="#ef4444" />
                            </TouchableOpacity>
                          </View>
                        )}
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
                  {/* Admin: update status */}
                  {isAdmin && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.cardBorder, paddingTop: SPACING.sm }}>
                      {ORDER_STATUSES.filter(s => s !== order.status).map(status => (
                        <TouchableOpacity key={status} onPress={() => updateOrderStatus.mutate({ id: order.id, status })}
                          style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                          <Text style={{ color: COLORS.textSecondary, fontSize: 10, textTransform: 'capitalize' }}>{status}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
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

      {/* Product CRUD Modal */}
      <Modal visible={showProductForm} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: COLORS.cardBg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' }}>
            <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
                <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>
                  {editingProduct ? 'Edit Product' : 'New Product'}
                </Text>
                <TouchableOpacity onPress={() => { setShowProductForm(false); setEditingProduct(null); }}>
                  <Icon name="x" size={24} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Image picker */}
              <TouchableOpacity onPress={pickProductImage} disabled={uploadingImg}
                style={{
                  height: 160, borderRadius: RADIUS.lg, overflow: 'hidden', marginBottom: SPACING.md,
                  backgroundColor: 'rgba(50,16,252,0.1)', alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1, borderColor: 'rgba(50,16,252,0.3)', borderStyle: 'dashed',
                }}>
                {uploadingImg ? (
                  <ActivityIndicator color={COLORS.primary} />
                ) : productForm.image_url ? (
                  <Image source={{ uri: productForm.image_url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Icon name="image" size={32} color={COLORS.primary} />
                    <Text style={{ color: COLORS.primary, fontSize: 12, marginTop: 6 }}>Tap to add product image</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Input label="Name *" value={productForm.name} onChangeText={(v: string) => updateProductField('name', v)} placeholder="Product name" />
              <Input label="Price *" value={productForm.price} onChangeText={(v: string) => updateProductField('price', v)} placeholder="29.99" keyboardType="decimal-pad" />
              <Input label="Image URL" value={productForm.image_url} onChangeText={(v: string) => updateProductField('image_url', v)} placeholder="https://..." />
              <Input label="Description" value={productForm.description} onChangeText={(v: string) => updateProductField('description', v)} placeholder="Description..." multiline numberOfLines={3} />
              <Input label="Stock Quantity" value={productForm.stock} onChangeText={(v: string) => updateProductField('stock', v)} placeholder="100" keyboardType="numeric" />

              {/* Category chips */}
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginBottom: 6, marginTop: 4 }}>Category</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.md }}>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <TouchableOpacity key={cat} onPress={() => updateProductField('category', cat)}
                    style={{
                      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
                      backgroundColor: productForm.category === cat ? COLORS.primary : 'rgba(255,255,255,0.08)',
                    }}>
                    <Text style={{ color: productForm.category === cat ? COLORS.white : COLORS.textSecondary, fontSize: 12, textTransform: 'capitalize' }}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Button
                title={saveProductMutation.isPending ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                onPress={() => saveProductMutation.mutate(productForm)}
                disabled={!productForm.name || !productForm.price || saveProductMutation.isPending}
                style={{ marginTop: SPACING.sm }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
