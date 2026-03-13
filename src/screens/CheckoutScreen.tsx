import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { AUTHNET_API_LOGIN_ID, AUTHNET_CLIENT_KEY, AUTHNET_SANDBOX } from '../config';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { Badge } from '../components/ui/Badge';

/* ──────────────────────────────────────────
   Accept.js bridge – runs inside a hidden WebView
   to tokenize card details without them ever
   touching our server or Supabase.
   ────────────────────────────────────────── */
function buildAcceptJsHtml() {
  const scriptUrl = AUTHNET_SANDBOX
    ? 'https://jstest.authorize.net/v1/Accept.js'
    : 'https://js.authorize.net/v1/Accept.js';

  return `<!DOCTYPE html><html><head>
<script src="${scriptUrl}"></script>
<script>
  function tokenize(cardNumber, expMonth, expYear, cardCode) {
    var authData = {
      clientKey: "${AUTHNET_CLIENT_KEY}",
      apiLoginID: "${AUTHNET_API_LOGIN_ID}"
    };
    var cardData = {
      cardNumber: cardNumber,
      month: expMonth,
      year: expYear,
      cardCode: cardCode
    };
    window.Accept.dispatchData({ authData: authData, cardData: cardData }, function(response) {
      if (response.messages.resultCode === 'Error') {
        var errors = response.messages.message.map(function(m){ return m.text; }).join(', ');
        window.ReactNativeWebView.postMessage(JSON.stringify({ error: errors }));
      } else {
        window.ReactNativeWebView.postMessage(JSON.stringify({ opaqueData: response.opaqueData }));
      }
    });
  }
  window.addEventListener('message', function(e) {
    try {
      var d = JSON.parse(e.data);
      if (d.action === 'tokenize') tokenize(d.cardNumber, d.expMonth, d.expYear, d.cardCode);
    } catch(ex){}
  });
</script>
</head><body></body></html>`;
}

/* ── field component ───────────────────── */
function Field({ label, value, onChangeText, placeholder, keyboardType, maxLength, secureTextEntry, autoCapitalize }: any) {
  return (
    <View style={{ marginBottom: SPACING.md }}>
      <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        keyboardType={keyboardType}
        maxLength={maxLength}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize || 'none'}
        style={{
          backgroundColor: COLORS.inputBg,
          borderWidth: 1,
          borderColor: COLORS.inputBorder,
          borderRadius: RADIUS.md,
          padding: SPACING.md,
          color: COLORS.white,
          fontSize: 15,
        }}
      />
    </View>
  );
}

/* ══════════════════════════════════════════
   CheckoutScreen
   ══════════════════════════════════════════ */
export default function CheckoutScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const webViewRef = useRef<WebView>(null);

  // Route params from MembershipsScreen, ShopScreen, EventDetailScreen, etc.
  const checkoutType = route?.params?.type || 'membership'; // 'membership' | 'shop' | 'ticket'
  const tier = route?.params?.tier || 'online';
  const cycle = route?.params?.cycle || 'monthly';
  const items = route?.params?.items || [];
  const planName = route?.params?.planName || tier;
  const amount = route?.params?.amount || 0;

  const [processing, setProcessing] = useState(false);
  const [complete, setComplete] = useState(false);
  const [orderId, setOrderId] = useState('');

  // Card fields
  const [cardNumber, setCardNumber] = useState('');
  const [expMonth, setExpMonth] = useState('');
  const [expYear, setExpYear] = useState('');
  const [cvv, setCvv] = useState('');

  // Billing fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');

  // Prefill from user
  useEffect(() => {
    if (user) {
      const parts = (user.full_name || '').split(' ');
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
    }
  }, [user]);

  // Calculate display total
  const displayTotal = checkoutType === 'shop'
    ? items.reduce((s: number, i: any) => s + (i.price * (i.quantity || 1)), 0)
    : amount;

  /* ── request tokenization in WebView ── */
  const handlePay = useCallback(() => {
    if (!cardNumber || !expMonth || !expYear || !cvv) {
      Alert.alert('Missing Info', 'Please fill in all card fields.');
      return;
    }
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to complete your purchase.');
      return;
    }
    setProcessing(true);
    webViewRef.current?.injectJavaScript(`
      tokenize("${cardNumber.replace(/\s/g, '')}", "${expMonth.padStart(2, '0')}", "${expYear}", "${cvv}");
      true;
    `);
  }, [cardNumber, expMonth, expYear, cvv, user]);

  /* ── receive token from WebView ── */
  const handleWebViewMessage = useCallback(async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      if (data.error) {
        setProcessing(false);
        Alert.alert('Card Error', data.error);
        return;
      }

      if (data.opaqueData) {
        // Call processPayment edge function
        const payload: any = {
          opaqueData: data.opaqueData,
          billingAddress: { firstName, lastName, address, city, state, zip, country: 'USA' },
        };

        if (checkoutType === 'membership') {
          payload.type = 'membership';
          payload.tier = tier;
          payload.cycle = cycle;
        } else {
          payload.type = 'shop';
          payload.items = items;
        }

        const result = await base44.functions.invoke('processPayment', payload);

        if (result?.error) {
          setProcessing(false);
          Alert.alert('Payment Failed', result.error);
          return;
        }

        setOrderId(result.order_number || '');
        setComplete(true);
        setProcessing(false);

        // Refresh queries
        queryClient.invalidateQueries({ queryKey: ['my-membership'] });
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        queryClient.invalidateQueries({ queryKey: ['cart-items'] });
      }
    } catch (err: any) {
      setProcessing(false);
      Alert.alert('Error', err.message || 'Something went wrong');
    }
  }, [firstName, lastName, address, city, state, zip, checkoutType, tier, cycle, items, queryClient]);

  /* ── format card number with spaces ── */
  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 16);
    const groups = cleaned.match(/.{1,4}/g);
    return groups ? groups.join(' ') : cleaned;
  };

  /* ── ORDER COMPLETE ── */
  if (complete) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
        <View style={{ alignItems: 'center', paddingTop: 60 }}>
          <View style={{
            width: 72, height: 72, borderRadius: 36,
            backgroundColor: COLORS.success + '20',
            alignItems: 'center', justifyContent: 'center',
            marginBottom: SPACING.lg,
          }}>
            <Icon name="check-circle" size={40} color={COLORS.success} />
          </View>
          <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: '700', marginBottom: SPACING.sm }}>
            Payment Successful!
          </Text>
          <Text style={{ color: COLORS.textSecondary, fontSize: 13, textAlign: 'center', marginBottom: SPACING.sm }}>
            {checkoutType === 'membership'
              ? `Your ${planName} membership is now active.`
              : `Your order has been placed.`}
          </Text>
          {orderId && (
            <Text style={{ color: COLORS.textMuted, fontSize: 11, marginBottom: SPACING.xl }}>
              Order: {orderId}
            </Text>
          )}
          <Button title="Back to Home" onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })} fullWidth />
        </View>
      </ScrollView>
    );
  }

  /* ── CHECKOUT FORM ── */
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Hidden WebView for Accept.js tokenization */}
      <WebView
        ref={webViewRef}
        source={{ html: buildAcceptJsHtml() }}
        onMessage={handleWebViewMessage}
        style={{ height: 0, width: 0, position: 'absolute', opacity: 0 }}
        javaScriptEnabled
        originWhitelist={['*']}
      />

      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <HeaderBack title="Checkout" onBack={() => navigation.goBack()} />

        {/* Order summary */}
        <Card style={{ marginBottom: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Icon name="receipt" size={16} color={COLORS.secondary} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700' }}>Order Summary</Text>
          </View>
          {checkoutType === 'membership' ? (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>{planName} Membership</Text>
                <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600' }}>${displayTotal.toFixed(2)}</Text>
              </View>
              <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Billed {cycle}</Text>
            </>
          ) : (
            items.map((item: any, i: number) => (
              <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>{item.name} × {item.quantity || 1}</Text>
                <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600' }}>${(item.price * (item.quantity || 1)).toFixed(2)}</Text>
              </View>
            ))
          )}
          <View style={{ borderTopWidth: 1, borderTopColor: COLORS.cardBorder, marginTop: SPACING.sm, paddingTop: SPACING.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '700' }}>Total</Text>
              <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '700' }}>${displayTotal.toFixed(2)}</Text>
            </View>
          </View>
        </Card>

        {/* Card details */}
        <Card style={{ marginBottom: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Icon name="card" size={16} color={COLORS.secondary} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700' }}>Payment Details</Text>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Icon name="lock" size={12} color={COLORS.success} />
            </View>
          </View>
          <Field
            label="Card Number"
            value={cardNumber}
            onChangeText={(t: string) => setCardNumber(formatCardNumber(t))}
            placeholder="4111 1111 1111 1111"
            keyboardType="number-pad"
            maxLength={19}
          />
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <View style={{ flex: 1 }}>
              <Field label="Month" value={expMonth} onChangeText={setExpMonth} placeholder="MM" keyboardType="number-pad" maxLength={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Year" value={expYear} onChangeText={setExpYear} placeholder="YYYY" keyboardType="number-pad" maxLength={4} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="CVV" value={cvv} onChangeText={setCvv} placeholder="123" keyboardType="number-pad" maxLength={4} secureTextEntry />
            </View>
          </View>
        </Card>

        {/* Billing address */}
        <Card style={{ marginBottom: SPACING.xl }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Icon name="location" size={16} color={COLORS.secondary} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700' }}>Billing Address</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <View style={{ flex: 1 }}>
              <Field label="First Name" value={firstName} onChangeText={setFirstName} placeholder="First" autoCapitalize="words" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Last Name" value={lastName} onChangeText={setLastName} placeholder="Last" autoCapitalize="words" />
            </View>
          </View>
          <Field label="Address" value={address} onChangeText={setAddress} placeholder="123 Main St" autoCapitalize="words" />
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <View style={{ flex: 2 }}>
              <Field label="City" value={city} onChangeText={setCity} placeholder="City" autoCapitalize="words" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="State" value={state} onChangeText={setState} placeholder="CA" autoCapitalize="characters" maxLength={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="ZIP" value={zip} onChangeText={setZip} placeholder="93101" keyboardType="number-pad" maxLength={5} />
            </View>
          </View>
        </Card>

        {/* Pay button */}
        <Button
          title={processing ? 'Processing...' : `Pay $${displayTotal.toFixed(2)}`}
          onPress={handlePay}
          disabled={processing}
          loading={processing}
          fullWidth
          size="lg"
        />

        <View style={{ alignItems: 'center', marginTop: SPACING.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="lock" size={11} color={COLORS.textMuted} style={{ marginRight: 4 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>
              Secured by Authorize.net · Card data never stored on our servers
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
