import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack, router, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { StatusBanners } from '@/components/Banners';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootStack() {
  const { ready, user } = useAuth();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // tapping an appointment reminder opens that appointment
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) router.push(url as any);
    });
    return () => sub.remove();
  }, []);

  if (!ready) return null;
  return (
    <>
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerTitleStyle: { fontWeight: '800', color: colors.primary },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.cream },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.cream },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Protected guard={!user}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="doctor/[id]" options={{ title: 'Profile' }} />
          <Stack.Screen name="service/[key]" options={{ title: 'Service' }} />
          <Stack.Screen name="book" options={{ title: 'Book appointment' }} />
          <Stack.Screen name="booked" options={{ title: 'Booking', headerBackVisible: false, headerLeft: () => null, gestureEnabled: false }} />
          <Stack.Screen name="appointment/[id]" options={{ title: 'Appointment' }} />
          <Stack.Screen name="request/[id]" options={{ title: 'Request' }} />
          <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
          <Stack.Screen name="profile-edit" options={{ title: 'Edit profile' }} />
          <Stack.Screen name="change-password" options={{ title: 'Change password' }} />
          <Stack.Screen name="history" options={{ title: 'Medical records' }} />
          <Stack.Screen name="help" options={{ title: 'Help & support' }} />
          <Stack.Screen name="callback" options={{ title: 'Request a callback' }} />
        </Stack.Protected>
      </Stack>
      <StatusBanners />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootStack />
        </AuthProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
