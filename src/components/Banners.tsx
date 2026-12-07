import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { onApiEvent } from '@/api/client';
import { colors } from '@/theme';

// "You're offline" and "Connecting to Carevaa…" (the live server can take a while to wake up)
export function StatusBanners() {
  const [offline, setOffline] = useState(false);
  const [slow, setSlow] = useState(false);
  const insets = useSafeAreaInsets();
  useEffect(() => NetInfo.addEventListener((st) => setOffline(st.isConnected === false || st.isInternetReachable === false)), []);
  useEffect(() => onApiEvent((e) => { if (e === 'slow') setSlow(true); if (e === 'settled') setSlow(false); }), []);
  if (!offline && !slow) return null;
  return (
    // shown near the bottom (above the tab bar / action buttons) so it never covers the header, back button or titles
    <View pointerEvents="none" style={[s.wrap, { bottom: insets.bottom + 92 }]}>
      <View style={[s.pill, { backgroundColor: offline ? colors.danger : colors.primary }]} accessibilityLiveRegion="polite">
        <Ionicons name={offline ? 'cloud-offline' : 'hourglass-outline'} size={15} color="#fff" />
        <Text style={s.text}>{offline ? 'You are offline' : 'Connecting to Carevaa… this can take up to a minute'}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, maxWidth: '92%' },
  text: { color: '#fff', fontSize: 12.5, fontWeight: '600', flexShrink: 1 },
});
