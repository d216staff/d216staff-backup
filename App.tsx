import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text, Platform } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { queryClient } from './src/lib/queryClient';
import { AuthProvider, useAuth } from './src/lib/AuthContext';
import { COLORS } from './src/lib/theme';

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
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Home" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Events"
        component={EventsScreen}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Events" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Videos"
        component={VideosScreen}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Videos" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Community"
        component={CommunityScreen}
        options={{
          tabBarIcon: ({ focused, color }) => <TabIcon label="Community" focused={focused} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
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
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Memberships" component={MembershipsScreen} />
      <Stack.Screen name="Shop" component={ShopScreen} />
      <Stack.Screen name="ArticleView" component={ArticleViewScreen} />
      <Stack.Screen name="Journal" component={JournalScreen} />
      <Stack.Screen name="MarqueeEvents" component={MarqueeEventsScreen} />
      <Stack.Screen name="Roadmap" component={RoadmapScreen} />
      <Stack.Screen name="Concierge" component={ConciergeScreen} />
      <Stack.Screen name="Marketplace" component={MarketplaceScreen} />
      <Stack.Screen name="MediaLibrary" component={MediaLibraryScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />

      {/* Staff screens */}
      <Stack.Screen name="StaffDashboard" component={StaffDashboardScreen} />
      <Stack.Screen name="StaffCheckIn" component={StaffCheckInScreen} />
      <Stack.Screen name="StaffTonightList" component={StaffTonightListScreen} />
      <Stack.Screen name="StaffChecklist" component={StaffChecklistScreen} />
      <Stack.Screen name="StaffDoorSales" component={StaffDoorSalesScreen} />
      <Stack.Screen name="StaffEvents" component={StaffEventsScreen} />
      <Stack.Screen name="StaffMembers" component={StaffMembersScreen} />
      <Stack.Screen name="StaffVolunteers" component={StaffVolunteersScreen} />
      <Stack.Screen name="StaffVolunteerManagement" component={StaffVolunteerManagementScreen} />
      <Stack.Screen name="StaffSync" component={StaffSyncScreen} />
      <Stack.Screen name="StaffVendors" component={StaffVendorsScreen} />
      <Stack.Screen name="StaffVenues" component={StaffVenuesScreen} />
      <Stack.Screen name="EventScanner" component={EventScannerScreen} />

      {/* Admin screens */}
      <Stack.Screen name="Admin" component={AdminScreen} />
      <Stack.Screen name="AdminPlans" component={AdminPlansScreen} />
      <Stack.Screen name="AdminSubscriptions" component={AdminSubscriptionsScreen} />
      <Stack.Screen name="EventCheckInAdmin" component={EventCheckInAdminScreen} />
      <Stack.Screen name="EventCheckInKiosk" component={EventCheckInKioskScreen} />
      <Stack.Screen name="GoogleCalendar" component={GoogleCalendarScreen} />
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
