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
  Modal,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Svg, { Path, Rect, G, Circle as SvgCircle, Defs, ClipPath } from 'react-native-svg';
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
import { LinearGradient } from 'expo-linear-gradient';

/* ── Card brand SVG icons ────────────────── */
function VisaIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.64} viewBox="0 0 780 500">
      <Rect width="780" height="500" rx="40" fill="#1A1F71" />
      <Path d="M293.2 348.7l33.4-195.8h53.4l-33.4 195.8H293.2zM551.5 157.6c-10.6-4-27.2-8.3-47.9-8.3-52.8 0-90 26.6-90.2 64.7-.3 28.2 26.6 43.9 46.9 53.3 20.8 9.6 27.8 15.8 27.7 24.4-.1 13.2-16.6 19.2-32 19.2-21.4 0-32.7-3-50.3-10.2l-6.9-3.1-7.5 43.8c12.5 5.5 35.6 10.2 59.6 10.5 56.2 0 92.7-26.3 93-66.9.2-22.3-14-39.3-44.8-53.3-18.7-9.1-30.1-15.1-30-24.3 0-8.1 9.7-16.8 30.6-16.8 17.5-.3 30.1 3.5 40 7.5l4.8 2.3 7.2-42.7h.2zM676.4 152.9h-41.3c-12.8 0-22.4 3.5-28 16.3l-79.4 179.5h56.2s9.2-24.2 11.3-29.5h68.6c1.6 6.9 6.5 29.5 6.5 29.5h49.7l-43.4-195.8h-.2zm-65.6 126.2c4.4-11.3 21.4-54.8 21.4-54.8-.3.5 4.4-11.4 7.1-18.8l3.6 17s10.3 47 12.5 56.6h-44.6zM247.1 152.9L194.7 287l-5.6-27.1c-9.7-31.2-40-65.1-73.9-82l47.9 170.7h56.6l84.2-195.8h-56.8v.1z" fill="#FFFFFF" />
      <Path d="M146.9 152.9H62.5l-.7 3.5c67.1 16.2 111.5 55.4 129.9 102.5l-18.7-90.1c-3.2-12.4-12.8-15.5-26.1-15.9z" fill="#F9A533" />
    </Svg>
  );
}

function MastercardIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.64} viewBox="0 0 780 500">
      <Rect width="780" height="500" rx="40" fill="#16366F" />
      <SvgCircle cx="310" cy="250" r="148" fill="#EB001B" />
      <SvgCircle cx="470" cy="250" r="148" fill="#F79E1B" />
      <Path d="M390 130.7c38.1 29.5 62.6 75.8 62.6 127.3s-24.5 97.8-62.6 127.3c-38.1-29.5-62.6-75.8-62.6-127.3s24.5-97.8 62.6-127.3z" fill="#FF5F00" />
    </Svg>
  );
}

function AmexIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.64} viewBox="0 0 780 500">
      <Rect width="780" height="500" rx="40" fill="#2E77BC" />
      <Path d="M40 221h43l9.7-22.5h21.7l9.7 22.5h84.8v-17.2l7.6 17.2h44l7.6-17.5v17.5H462l-.1-31.6 3.3-.2c2.3.1 3 .3 3 4.2V221h115v-8.5c9.3 4.5 23.8 8.5 42.8 8.5h45.7l9.8-22.5h21.7l9.6 22.5h88.4v-21.3l13.4 21.3h70.9v-142h-70.2V97l-9.8-18.3H736v18.3l-9.8-18.3H658l-30.8 68.6V78.7h-78.2L540 102l-9.3-23.3H362V97l-8-18.3h-61l-34.3 77V78.7H179l-14.4 31.2-14.7-31.2H70v140.6L40 221z" fill="white" />
    </Svg>
  );
}

function DiscoverIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.64} viewBox="0 0 780 500">
      <Rect width="780" height="500" rx="40" fill="#FFFFFF" />
      <Rect x="2" y="2" width="776" height="496" rx="38" fill="#F47216" fillOpacity="0.1" stroke="#F47216" strokeWidth="2" />
      <SvgCircle cx="397" cy="250" r="80" fill="#F47216" />
      <Path d="M120 215c0-20 13-35 33-35 10 0 18 4 24 11l-8 8c-4-5-10-8-16-8-14 0-22 11-22 24s8 24 22 24c6 0 12-3 16-8l8 8c-6 7-14 11-24 11-20 0-33-15-33-35zm79-33h12v66h-12v-66zm46 68c-16 0-27-7-27-19h13c0 6 6 9 15 9s13-3 13-8c0-13-39-5-39-28 0-11 10-19 25-19 14 0 25 6 27 17h-13c-1-5-6-8-14-8-8 0-13 3-13 8 0 13 39 5 39 28 0 12-10 20-26 20z" fill="#231F20" />
    </Svg>
  );
}

function ApplePayButton({ onPress, amount }: { onPress: () => void; amount: string }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={{
        backgroundColor: '#000000',
        borderRadius: RADIUS.md,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        flex: 1,
        marginRight: SPACING.sm / 2,
      }}
    >
      <Svg width={20} height={24} viewBox="0 0 170 170" style={{ marginRight: 6 }}>
        <Path d="M150.4 130.2c-2.8 6.5-6.1 12.5-10 18-5.3 7.5-9.6 12.7-13 15.6-5.2 4.8-10.7 7.2-16.7 7.4-4.3 0-9.5-1.2-15.5-3.7-6.1-2.5-11.7-3.7-16.7-3.7-5.3 0-11 1.2-17.1 3.7-6.1 2.5-11 3.8-14.8 3.9-5.7.3-11.4-2.2-17-7.6-3.7-3.2-8.3-8.6-13.8-16.4-5.9-8.3-10.7-18-14.5-29-4.1-11.9-6.1-23.4-6.1-34.5 0-12.8 2.8-23.8 8.3-33 4.3-7.4 10.1-13.2 17.2-17.4 7.2-4.2 14.9-6.4 23.2-6.5 4.6 0 10.5 1.4 17.9 4.2 7.4 2.8 12.1 4.2 14.2 4.2 1.6 0 6.9-1.7 15.8-5 8.5-3.1 15.6-4.4 21.5-3.8 15.9 1.3 27.8 7.6 35.7 19-14.2 8.6-21.2 20.7-21.1 36.1.1 12 4.5 22 13.2 29.8 3.9 3.7 8.3 6.6 13.1 8.6-.8 3.8-2.4 7.4-4.2 10.7zM118.1 10c0 9.4-3.4 18.2-10.3 26.3-8.3 9.7-18.3 15.3-29.2 14.4-.1-1.1-.2-2.3-.2-3.6 0-9 4-18.7 11-26.6 3.5-4 8-7.4 13.4-10 5.4-2.6 10.5-4.1 15.3-4.3.1 1.3.2 2.5.2 3.8z" fill="white" />
      </Svg>
      <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '600', letterSpacing: 0.3 }}>Pay</Text>
    </TouchableOpacity>
  );
}

function GooglePayButton({ onPress, amount }: { onPress: () => void; amount: string }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: RADIUS.md,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        flex: 1,
        marginLeft: SPACING.sm / 2,
        borderWidth: 1,
        borderColor: '#DADCE0',
      }}
    >
      <Svg width={20} height={20} viewBox="0 0 48 48" style={{ marginRight: 6 }}>
        <Path d="M43.6 20.1H42V20H24v8h11.3C33.9 33.1 29.4 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34 6 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z" fill="#FFC107" />
        <Path d="M6.3 14.7l6.6 4.8C14.5 15.5 18.8 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34 6 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" fill="#FF3D00" />
        <Path d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.4 0-9.9-3.5-11.5-8.3l-6.5 5C9.5 39.6 16.2 44 24 44z" fill="#4CAF50" />
        <Path d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.7 39.5 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" fill="#1976D2" />
      </Svg>
      <Text style={{ color: '#3C4043', fontSize: 16, fontWeight: '600', letterSpacing: 0.3 }}>Pay</Text>
    </TouchableOpacity>
  );
}

/* ── Card brand row ────────────────────── */
function CardBrandRow() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: SPACING.sm }}>
      <VisaIcon size={32} />
      <MastercardIcon size={32} />
      <AmexIcon size={32} />
      <DiscoverIcon size={32} />
    </View>
  );
}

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
function Field({ label, value, onChangeText, placeholder, keyboardType, maxLength, secureTextEntry, autoCapitalize, textContentType }: any) {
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
        textContentType={textContentType}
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

/* ── month / year picker ───────────────── */
const MONTHS = [
  { value: '01', label: '01 — January' },
  { value: '02', label: '02 — February' },
  { value: '03', label: '03 — March' },
  { value: '04', label: '04 — April' },
  { value: '05', label: '05 — May' },
  { value: '06', label: '06 — June' },
  { value: '07', label: '07 — July' },
  { value: '08', label: '08 — August' },
  { value: '09', label: '09 — September' },
  { value: '10', label: '10 — October' },
  { value: '11', label: '11 — November' },
  { value: '12', label: '12 — December' },
];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 12 }, (_, i) => {
  const y = String(CURRENT_YEAR + i);
  return { value: y, label: y };
});

function PickerWheel({ visible, onClose, title, items, selectedValue, onSelect }: {
  visible: boolean; onClose: () => void; title: string;
  items: { value: string; label: string }[]; selectedValue: string;
  onSelect: (v: string) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}>
        <TouchableOpacity activeOpacity={1} onPress={() => {}} style={{ backgroundColor: COLORS.cardBg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: Dimensions.get('window').height * 0.45 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700' }}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={{ color: COLORS.secondary, fontSize: 14, fontWeight: '600' }}>Done</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={items}
            keyExtractor={(item) => item.value}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 30 }}
            renderItem={({ item }) => {
              const isSelected = item.value === selectedValue;
              return (
                <TouchableOpacity
                  onPress={() => { onSelect(item.value); onClose(); }}
                  style={{ paddingVertical: 14, paddingHorizontal: SPACING.lg, backgroundColor: isSelected ? COLORS.primary + '30' : 'transparent' }}
                >
                  <Text style={{ color: isSelected ? COLORS.white : COLORS.textSecondary, fontSize: 16, fontWeight: isSelected ? '700' : '400' }}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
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

  // Picker visibility
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);

  // Address suggestions
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Prefill from user
  useEffect(() => {
    if (user) {
      const parts = (user.full_name || '').split(' ');
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
    }
  }, [user]);

  // Fetch address suggestions from Apple MapKit-style approach via native autofill
  // We use textContentType for native iOS autofill; for typed suggestions we query a simple geocoding endpoint
  const fetchAddressSuggestions = useCallback(async (query: string) => {
    if (query.length < 4) { setAddressSuggestions([]); setShowSuggestions(false); return; }
    try {
      // Bias results to Santa Barbara / LA timezone area (viewbox: SB region, bounded)
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&limit=5&viewbox=-120.5,34.0,-118.0,35.0&bounded=1&q=${encodeURIComponent(query)}`,
        { headers: { 'User-Agent': 'District216App/1.0' } }
      );
      const data = await resp.json();
      const results = data.map((r: any) => r.display_name as string).filter(Boolean);
      setAddressSuggestions(results);
      setShowSuggestions(results.length > 0);
    } catch {
      setAddressSuggestions([]);
      setShowSuggestions(false);
    }
  }, []);

  const selectSuggestion = useCallback((suggestion: string) => {
    const parts = suggestion.split(',').map((s: string) => s.trim());
    // Typical Nominatim format: "street, city, county, state, zip, country"
    if (parts.length >= 4) {
      setAddress(parts[0]);
      setCity(parts[1]);
      // State is usually the 3rd or 4th part, look for a 2-letter abbreviation or state name
      const statePart = parts.find((p: string) => /^[A-Z]{2}$/.test(p)) || parts[parts.length - 3] || '';
      setState(statePart.slice(0, 2).toUpperCase());
      const zipPart = parts.find((p: string) => /^\d{5}/.test(p)) || '';
      setZip(zipPart.slice(0, 5));
    } else {
      setAddress(suggestion);
    }
    setShowSuggestions(false);
    setAddressSuggestions([]);
  }, []);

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

        const { data: result } = await base44.functions.invoke('processPayment', payload);

        if (result?.error) {
          setProcessing(false);
          Alert.alert('Payment Failed', result.error);
          return;
        }

        setOrderId(result?.order_number || '');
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

        {/* Express checkout */}
        <View style={{ marginBottom: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
            <Icon name="flash-outline" size={14} color={COLORS.textMuted} style={{ marginRight: 4 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 }}>Express Checkout</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <ApplePayButton onPress={() => Alert.alert('Apple Pay', 'Apple Pay integration will be available soon. Please use card payment for now.')} amount={displayTotal.toFixed(2)} />
            <GooglePayButton onPress={() => Alert.alert('Google Pay', 'Google Pay integration will be available soon. Please use card payment for now.')} amount={displayTotal.toFixed(2)} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: SPACING.md }}>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.cardBorder }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 11, marginHorizontal: SPACING.sm, fontWeight: '500' }}>or pay with card</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.cardBorder }} />
          </View>
        </View>

        {/* Order summary */}
        <Card style={{ marginBottom: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Icon name="receipt" size={16} color={COLORS.secondary} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700' }}>Order Summary</Text>
          </View>
          {checkoutType === 'membership' ? (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, flex: 1, flexWrap: 'wrap', marginRight: SPACING.md }}>{planName} Membership</Text>
                <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600', flexShrink: 0, textAlign: 'right', minWidth: 55 }}>${displayTotal.toFixed(2)}</Text>
              </View>
              <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Billed {cycle}</Text>
            </>
          ) : (
            items.map((item: any, i: number) => (
              <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, flex: 1, flexWrap: 'wrap', marginRight: SPACING.md }}>{item.name} × {item.quantity || 1}</Text>
                <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600', flexShrink: 0, textAlign: 'right', minWidth: 55 }}>${(item.price * (item.quantity || 1)).toFixed(2)}</Text>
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
          <CardBrandRow />
          <View style={{ height: SPACING.sm }} />
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <View style={{ flex: 1 }}>
              <View style={{ marginBottom: SPACING.md }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Month</Text>
                <TouchableOpacity
                  onPress={() => setShowMonthPicker(true)}
                  style={{ backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.inputBorder, borderRadius: RADIUS.md, padding: SPACING.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Text style={{ color: expMonth ? COLORS.white : COLORS.textMuted, fontSize: 15 }}>{expMonth || 'MM'}</Text>
                  <Icon name="chevron-down" size={14} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ marginBottom: SPACING.md }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Year</Text>
                <TouchableOpacity
                  onPress={() => setShowYearPicker(true)}
                  style={{ backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.inputBorder, borderRadius: RADIUS.md, padding: SPACING.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Text style={{ color: expYear ? COLORS.white : COLORS.textMuted, fontSize: 15 }}>{expYear || 'YYYY'}</Text>
                  <Icon name="chevron-down" size={14} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Field label="CVV" value={cvv} onChangeText={setCvv} placeholder="123" keyboardType="number-pad" maxLength={4} secureTextEntry />
            </View>
          </View>
        </Card>

        {/* Picker modals */}
        <PickerWheel visible={showMonthPicker} onClose={() => setShowMonthPicker(false)} title="Expiration Month" items={MONTHS} selectedValue={expMonth} onSelect={setExpMonth} />
        <PickerWheel visible={showYearPicker} onClose={() => setShowYearPicker(false)} title="Expiration Year" items={YEARS} selectedValue={expYear} onSelect={setExpYear} />

        {/* Billing address */}
        <Card style={{ marginBottom: SPACING.xl }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <Icon name="location" size={16} color={COLORS.secondary} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700' }}>Billing Address</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 11, marginLeft: 6, fontStyle: 'italic' }}>(Optional)</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <View style={{ flex: 1 }}>
              <Field label="First Name" value={firstName} onChangeText={setFirstName} placeholder="First" autoCapitalize="words" textContentType="givenName" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Last Name" value={lastName} onChangeText={setLastName} placeholder="Last" autoCapitalize="words" textContentType="familyName" />
            </View>
          </View>
          <View style={{ marginBottom: SPACING.md }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 11, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Address</Text>
            <TextInput
              value={address}
              onChangeText={(t: string) => { setAddress(t); fetchAddressSuggestions(t); }}
              placeholder="123 Main St"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="words"
              textContentType="streetAddressLine1"
              style={{ backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.inputBorder, borderRadius: RADIUS.md, padding: SPACING.md, color: COLORS.white, fontSize: 15 }}
            />
            {showSuggestions && addressSuggestions.length > 0 && (
              <View style={{ backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.cardBorder, borderRadius: RADIUS.md, marginTop: 4, overflow: 'hidden' }}>
                {addressSuggestions.map((s, i) => (
                  <TouchableOpacity key={i} onPress={() => selectSuggestion(s)} style={{ padding: SPACING.sm, borderBottomWidth: i < addressSuggestions.length - 1 ? 1 : 0, borderBottomColor: COLORS.cardBorder }}>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12 }} numberOfLines={2}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <View style={{ flex: 2 }}>
              <Field label="City" value={city} onChangeText={setCity} placeholder="City" autoCapitalize="words" textContentType="addressCity" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="State" value={state} onChangeText={setState} placeholder="CA" autoCapitalize="characters" maxLength={2} textContentType="addressState" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="ZIP" value={zip} onChangeText={setZip} placeholder="93101" keyboardType="number-pad" maxLength={5} textContentType="postalCode" />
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

        {/* Security trust section */}
        <View style={{ marginTop: SPACING.lg, paddingHorizontal: SPACING.sm }}>
          {/* Shield + lock row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.success + '20', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
              <Icon name="shield-checkmark-outline" size={16} color={COLORS.success} />
            </View>
            <Text style={{ color: COLORS.success, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 }}>SECURE CHECKOUT</Text>
          </View>

          {/* Trust badges row */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, marginBottom: SPACING.sm }}>
            <View style={{ alignItems: 'center' }}>
              <Icon name="lock-closed-outline" size={18} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, fontSize: 8, marginTop: 2, fontWeight: '600' }}>SSL</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Icon name="shield-outline" size={18} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, fontSize: 8, marginTop: 2, fontWeight: '600' }}>PCI DSS</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Icon name="eye-off-outline" size={18} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, fontSize: 8, marginTop: 2, fontWeight: '600' }}>PRIVATE</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Icon name="checkmark-circle-outline" size={18} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, fontSize: 8, marginTop: 2, fontWeight: '600' }}>VERIFIED</Text>
            </View>
          </View>

          {/* Authorize.net badge */}
          <View style={{ alignItems: 'center', marginBottom: SPACING.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
              <Icon name="lock" size={10} color={COLORS.success} style={{ marginRight: 4 }} />
              <Text style={{ color: COLORS.textMuted, fontSize: 9, fontWeight: '600' }}>Powered by </Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 9, fontWeight: '700' }}>Authorize.net</Text>
            </View>
          </View>

          {/* Accepted cards */}
          <View style={{ alignItems: 'center', marginBottom: SPACING.sm }}>
            <CardBrandRow />
          </View>

          {/* Fine print */}
          <Text style={{ color: COLORS.textMuted, fontSize: 9, textAlign: 'center', lineHeight: 14, flexWrap: 'wrap' }}>
            Your payment information is encrypted and securely processed.{"\n"}Card data is never stored on our servers.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
