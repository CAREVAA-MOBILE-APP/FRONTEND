import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';

type Icon = keyof typeof Ionicons.glyphMap;
const TAB: Record<string, [string, Icon, Icon]> = {
  home: ['Home', 'home', 'home-outline'],
  doctors: ['Doctors', 'medkit', 'medkit-outline'],
  services: ['Services', 'grid', 'grid-outline'],
  bookings: ['Bookings', 'calendar', 'calendar-outline'],
  profile: ['Profile', 'person-circle', 'person-circle-outline'],
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={({ route }) => {
        const [title, on, off] = TAB[route.name] || [route.name, 'ellipse', 'ellipse-outline'];
        return {
          title,
          tabBarIcon: ({ focused, color, size }) => <Ionicons name={focused ? on : off} size={size - 1} color={color as string} />,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.secondary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: { fontSize: 11.5, fontWeight: '700' },
          tabBarStyle: { borderTopColor: colors.border, backgroundColor: '#fff', height: 64 + insets.bottom, paddingTop: 6, paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 6) },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.cream },
          headerTitleStyle: { fontWeight: '800', color: colors.primary, fontSize: 20 },
          headerTitleAlign: 'left',
          sceneStyle: { backgroundColor: colors.cream },
        };
      }}
    >
      <Tabs.Screen name="home" options={{ headerShown: false }} />
      <Tabs.Screen name="doctors" options={{ title: 'Doctors', headerTitle: 'Find doctors & care' }} />
      <Tabs.Screen name="services" options={{ headerTitle: 'Our services' }} />
      <Tabs.Screen name="bookings" options={{ headerTitle: 'My bookings' }} />
      <Tabs.Screen name="profile" options={{ headerTitle: 'My profile' }} />
    </Tabs>
  );
}
