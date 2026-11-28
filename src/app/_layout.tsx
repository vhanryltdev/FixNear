import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Platform, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { BrandedLoadingScreen } from '@/components/ui/BrandedLoadingScreen';
import { AuthProvider } from '@/contexts/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import { LocationProvider } from '@/contexts/LocationContext';
import { LocationPicker } from '@/components/location-picker';
import { PresenceProvider } from '@/contexts/PresenceContext';

if (Platform.OS !== 'web') {
  SplashScreen.preventAutoHideAsync().catch(() => { });
}

function AppNavigator() {
  const { isLoading } = useAuth();

  // Show branded loading screen only during initial startup
  if (isLoading) {
    return <BrandedLoadingScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="explore" />
      <Stack.Screen name="search" />
      <Stack.Screen name="problem-finder" />
      <Stack.Screen name="book" />
      <Stack.Screen name="bookings" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="admin" />
      <Stack.Screen name="services/[id]" />
      <Stack.Screen name="providers/[id]" />
      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <PresenceProvider>
      <LocationProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <StatusBar style="dark" />
          <AnimatedSplashOverlay />
          <AppNavigator />
          <LocationPicker />
        </ThemeProvider>
      </LocationProvider>
      </PresenceProvider>
    </AuthProvider>
  );
}
