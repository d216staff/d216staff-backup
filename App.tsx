import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text, Platform } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { queryClient } from './src/lib/queryClient';
import { AuthProvider, useAuth } from './src/lib/AuthContext';
import { COLORS } from './src/lib/theme';
import { AppHeader } from './src/components/ui/AppHeader';

import { Ionicons } from '@expo/vector-icons';

// Tab screens
import HomeScreen from './src/screens/HomeScreen';
import EventsScreen from './src/screens/EventsScreen';
import VideosScreen from './src/screens/VideosScreen';
import CommunityScreen from './src/screens/CommunityScreen';
import ProfileScreen from './src/screens/ProfileScreen';

// Public screens
import AboutScreen from './src/screens/AboutScreen';
import MembershipsScreen from './src/screens/MembershipsScreen';
import ShopScreen from './src/screens/ShopScreen';
import ArticleViewScreen from './src/screens/ArticleViewScreen';
import JournalScreen from './src/screens/JournalScreen';
import MarqueeEventsScreen from './src/screens/MarqueeEventsScreen';
import RoadmapScreen from './src/screens/RoadmapScreen';
import ConciergeScreen from './src/screens/ConciergeScreen';
import MarketplaceScreen from './src/screens/MarketplaceScreen';
import MediaLibraryScreen from './src/screens/MediaLibraryScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import EventDetailScreen from './src/screens/EventDetailScreen';

// Staff screens
import StaffDashboardScreen from './src/screens/StaffDashboardScreen';
import StaffCheckInScreen from './src/screens/StaffCheckInScreen';
import StaffTonightListScreen from './src/screens/StaffTonightListScreen';
import StaffChecklistScreen from './src/screens/StaffChecklistScreen';
import StaffDoorSalesScreen from './src/screens/StaffDoorSalesScreen';
import StaffEventsScreen from './src/screens/StaffEventsScreen';
import StaffMembersScreen from './src/screens/StaffMembersScreen';
import StaffVolunteersScreen from './src/screens/StaffVolunteersScreen';
import StaffVolunteerManagementScreen from './src/screens/StaffVolunteerManagementScreen';
import StaffSyncScreen from './src/screens/StaffSyncScreen';
import StaffVendorsScreen from './src/screens/StaffVendorsScreen';
import StaffVenuesScreen from './src/screens/StaffVenuesScreen';

// Admin screens
import AdminScreen from './src/screens/AdminScreen';
import AdminPlansScreen from './src/screens/AdminPlansScreen';
import AdminSubscriptionsScreen from './src/screens/AdminSubscriptionsScreen';
import EventCheckInAdminScreen from './src/screens/EventCheckInAdminScreen';
import EventCheckInKioskScreen from './src/screens/EventCheckInKioskScreen';
import EventScannerScreen from './src/screens/EventScannerScreen';
import GoogleCalendarScreen from './src/screens/GoogleCalendarScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const D216Theme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.background,
    text: COLORS.white,
    border: COLORS.cardBorder,
    notification: COLORS.primary,
  },
};

// Tab icons using vector glyphs
type IoniconsName = keyof typeof Ionicons.glyphMap;

const TAB_ICONS: Record<string, { active: IoniconsName; inactive: IoniconsName }> = {
  Home: { active: 'home', inactive: 'home-outline' },
  Events: { active: 'calendar', inactive: 'calendar-outline' },
  Videos: { active: 'videocam', inactive: 'videocam-outline' },
  Community: { active: 'chatbubbles', inactive: 'chatbubbles-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
};

function TabIcon({ label, focused, color }: { label: string; focused: boolean; color: string }) {
  const icon = TAB_ICONS[label];
  const name = focused ? icon?.active : icon?.inactive;
  return (
    <Ionicons name={name || 'ellipse-outline'} size={22} color={color} />
  );
}

/**
 * HOC that wraps any screen component with safe area top padding + AppHeader.
 * Components are memoized to prevent unnecessary re-renders.
 */
const safeAreaCache = new Map<React.ComponentType<any>, React.ComponentType<any>>();

function withSafeArea(ScreenComponent: React.ComponentType<any>) {
  if (safeAreaCache.has(ScreenComponent)) return safeAreaCache.get(ScreenComponent)!;

  function SafeScreen(props: any) {
    const insets = useSafeAreaInsets();
    return (
      <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: COLORS.background }}>
        <AppHeader navigation={props.navigation} />
        <ScreenComponent {...props} />
      </View>
    );
  }
  SafeScreen.displayName = `SafeArea(${ScreenComponent.displayName || ScreenComponent.name || 'Screen'})`;
  safeAreaCache.set(ScreenComponent, SafeScreen);
  return SafeScreen;
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: 'rgba(32, 18, 77, 0.98)',
          borderTopColor: COLORS.cardBorder,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 8,
          position: 'absolute',
          elevation: 0,
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={withSafeArea(HomeScreen)}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Home" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Events"
        component={withSafeArea(EventsScreen)}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Events" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Videos"
        component={withSafeArea(VideosScreen)}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Videos" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Community"
        component={withSafeArea(CommunityScreen)}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Community" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={withSafeArea(ProfileScreen)}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Profile" focused={focused} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

const stackScreenOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: COLORS.background },
  animation: 'slide_from_right' as const,
};

function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      {/* Main tab navigator */}
      <Stack.Screen name="MainTabs" component={MainTabs} />

      {/* Public screens */}
      <Stack.Screen name="About" component={withSafeArea(AboutScreen)} />
      <Stack.Screen name="Login" component={withSafeArea(ProfileScreen)} />
      <Stack.Screen name="Memberships" component={withSafeArea(MembershipsScreen)} />
      <Stack.Screen name="Shop" component={withSafeArea(ShopScreen)} />
      <Stack.Screen name="ArticleView" component={withSafeArea(ArticleViewScreen)} />
      <Stack.Screen name="Journal" component={withSafeArea(JournalScreen)} />
      <Stack.Screen name="MarqueeEvents" component={withSafeArea(MarqueeEventsScreen)} />
      <Stack.Screen name="Roadmap" component={withSafeArea(RoadmapScreen)} />
      <Stack.Screen name="Concierge" component={withSafeArea(ConciergeScreen)} />
      <Stack.Screen name="Marketplace" component={withSafeArea(MarketplaceScreen)} />
      <Stack.Screen name="MediaLibrary" component={withSafeArea(MediaLibraryScreen)} />
      <Stack.Screen name="Checkout" component={withSafeArea(CheckoutScreen)} />
      <Stack.Screen name="EventDetail" component={withSafeArea(EventDetailScreen)} />

      {/* Staff screens */}
      <Stack.Screen name="StaffDashboard" component={withSafeArea(StaffDashboardScreen)} />
      <Stack.Screen name="StaffCheckIn" component={withSafeArea(StaffCheckInScreen)} />
      <Stack.Screen name="StaffTonightList" component={withSafeArea(StaffTonightListScreen)} />
      <Stack.Screen name="StaffChecklist" component={withSafeArea(StaffChecklistScreen)} />
      <Stack.Screen name="StaffDoorSales" component={withSafeArea(StaffDoorSalesScreen)} />
      <Stack.Screen name="StaffEvents" component={withSafeArea(StaffEventsScreen)} />
      <Stack.Screen name="StaffMembers" component={withSafeArea(StaffMembersScreen)} />
      <Stack.Screen name="StaffVolunteers" component={withSafeArea(StaffVolunteersScreen)} />
      <Stack.Screen name="StaffVolunteerManagement" component={withSafeArea(StaffVolunteerManagementScreen)} />
      <Stack.Screen name="StaffSync" component={withSafeArea(StaffSyncScreen)} />
      <Stack.Screen name="StaffVendors" component={withSafeArea(StaffVendorsScreen)} />
      <Stack.Screen name="StaffVenues" component={withSafeArea(StaffVenuesScreen)} />
      <Stack.Screen name="EventScanner" component={withSafeArea(EventScannerScreen)} />

      {/* Admin screens */}
      <Stack.Screen name="Admin" component={withSafeArea(AdminScreen)} />
      <Stack.Screen name="AdminPlans" component={withSafeArea(AdminPlansScreen)} />
      <Stack.Screen name="AdminSubscriptions" component={withSafeArea(AdminSubscriptionsScreen)} />
      <Stack.Screen name="EventCheckInAdmin" component={withSafeArea(EventCheckInAdminScreen)} />
      <Stack.Screen name="EventCheckInKiosk" component={withSafeArea(EventCheckInKioskScreen)} />
      <Stack.Screen name="GoogleCalendar" component={withSafeArea(GoogleCalendarScreen)} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <NavigationContainer theme={D216Theme}>
            <StatusBar style="light" />
            <AppNavigator />
          </NavigationContainer>
          <Toast />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
