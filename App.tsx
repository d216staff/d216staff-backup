import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text } from 'react-native';
import { NavigationContainer, DefaultTheme, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import * as Linking from 'expo-linking';
import { queryClient } from './src/lib/queryClient';
import { AuthProvider, useAuth } from './src/lib/AuthContext';
import { COLORS } from './src/lib/theme';
import { GLASS } from './src/lib/theme';
import { AppHeader } from './src/components/ui/AppHeader';
import { FloatingTabBar } from './src/components/ui/FloatingTabBar';
import { usePushNotifications } from './src/hooks/usePushNotifications';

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
import ChatThreadScreen from './src/screens/ChatThreadScreen';
import ThreadBubblesScreen from './src/screens/ThreadBubblesScreen';
import VideoPlayerScreen from './src/screens/VideoPlayerScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';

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

// Deep linking configuration
const linking = {
  prefixes: [Linking.createURL('/'), 'd216://'],
  config: {
    screens: {
      MainTabs: {
        screens: {
          Home: 'home',
          Events: 'events',
          Videos: 'videos',
          Community: 'community',
          Profile: 'profile',
        },
      },
      EventDetail: 'event/:id',
      Notifications: 'notifications',
      // Auth callback is handled by Linking listener in AuthContext, not navigation
    },
  },
};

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

/**
 * HOC that wraps any screen component with the floating AppHeader.
 * Content starts at the top and scrolls underneath the glass header.
 * Components are memoized to prevent unnecessary re-renders.
 */
const safeAreaCache = new Map<string, React.ComponentType<any>>();

function withSafeArea(ScreenComponent: React.ComponentType<any>, opts?: { fullBleed?: boolean }) {
  const key = (ScreenComponent.displayName || ScreenComponent.name || 'S') + (opts?.fullBleed ? '_fb' : '');
  if (safeAreaCache.has(key)) return safeAreaCache.get(key)!;

  function SafeScreen(props: any) {
    const insets = useSafeAreaInsets();
    const topPad = insets.top + GLASS.headerHeight + GLASS.floatMargin + 4;
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, paddingTop: opts?.fullBleed ? 0 : topPad }}>
        <ScreenComponent {...props} contentTopPadding={topPad} />
        <AppHeader navigation={props.navigation} />
      </View>
    );
  }
  SafeScreen.displayName = `SafeArea(${ScreenComponent.displayName || ScreenComponent.name || 'Screen'})`;
  safeAreaCache.set(key, SafeScreen);
  return SafeScreen;
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { position: 'absolute' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={withSafeArea(HomeScreen, { fullBleed: true })}
        options={{ tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Events"
        component={withSafeArea(EventsScreen)}
        options={{ tabBarLabel: 'Events' }}
      />
      <Tab.Screen
        name="Videos"
        component={withSafeArea(VideosScreen)}
        options={{ tabBarLabel: 'Videos' }}
      />
      <Tab.Screen
        name="Community"
        component={withSafeArea(CommunityScreen)}
        options={{ tabBarLabel: 'Community' }}
      />
      <Tab.Screen
        name="Profile"
        component={withSafeArea(ProfileScreen)}
        options={{ tabBarLabel: 'Profile' }}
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
  const navigation = useNavigation();
  usePushNotifications(navigation);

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
      <Stack.Screen name="ChatThread" component={withSafeArea(ChatThreadScreen)} />
      <Stack.Screen name="ThreadBubbles" component={withSafeArea(ThreadBubblesScreen)} />
      <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} />
      <Stack.Screen name="Notifications" component={withSafeArea(NotificationsScreen)} />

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
          <NavigationContainer theme={D216Theme} linking={linking}>
            <StatusBar style="light" />
            <AppNavigator />
          </NavigationContainer>
          <Toast />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
