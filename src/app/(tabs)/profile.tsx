import React from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useAuth } from '@/auth/AuthContext';
import { Screen } from '@/components/Screen';
import { Avatar, Card } from '@/components/ui';
import { WEBSITE } from '@/lib/config';
import { colors } from '@/theme';

type Item = [keyof typeof Ionicons.glyphMap, string, () => void];

export default function Profile() {
  const { user, logout } = useAuth();
  const confirmLogout = () => {
    if (Platform.OS === 'web') { logout(); return; }
    Alert.alert('Sign out', 'Do you want to sign out of Carevaa on this device?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => logout() }]);
  };
  const groups: Item[][] = [
    [
      ['person-outline', 'Edit profile', () => router.push('/profile-edit')],
      ['document-text-outline', 'Medical records', () => router.push('/history')],
      ['chatbubbles-outline', 'Request a callback', () => router.push('/callback')],
      ['notifications-outline', 'Notifications', () => router.push('/notifications')],
      ['lock-closed-outline', 'Change password', () => router.push('/change-password')],
    ],
    [
      ['headset-outline', 'Help & support', () => router.push('/help')],
      ['shield-checkmark-outline', 'Privacy policy', () => Linking.openURL(`${WEBSITE}/privacy-policy`)],
      ['document-text-outline', 'Terms of service', () => Linking.openURL(`${WEBSITE}/terms`)],
    ],
  ];
  const who = user?.careFor && user.careFor !== 'Myself' ? `Caring for ${user.patientName || user.careFor.toLowerCase()}` : null;
  return (
    <Screen edges={[]}>
      <Card style={s.head}>
        <Avatar name={user?.name} size={64} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.name} numberOfLines={1}>{user?.name}</Text>
          {!!(user?.email || user?.phone) && <Text style={s.sub} numberOfLines={1}>{[user?.phone && `+91 ${String(user.phone).slice(-10)}`, user?.email].filter(Boolean).join(' · ')}</Text>}
          {!!who && <Text style={s.who}>{who}</Text>}
        </View>
      </Card>
      <View style={s.facts}>
        {[['Age', user?.age ?? '–'], ['Gender', user?.gender || '–'], ['Blood', user?.bloodGroup || '–'], ['City', user?.city || '–']].map(([k, v]) => (
          <View key={String(k)} style={s.fact}><Text style={s.factV} numberOfLines={1}>{String(v)}</Text><Text style={s.factK}>{k}</Text></View>
        ))}
      </View>
      {groups.map((g, i) => (
        <Card key={i} style={{ padding: 0, marginTop: 16 }}>
          {g.map(([icon, label, onPress], j) => (
            <Pressable key={label} onPress={onPress} style={({ pressed }) => [s.item, j > 0 && s.sep, pressed && { backgroundColor: colors.tint }]} accessibilityRole="button">
              <Ionicons name={icon} size={20} color={colors.accent} />
              <Text style={s.itemText}>{label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </Card>
      ))}
      <Card style={{ padding: 0, marginTop: 16 }}>
        <Pressable onPress={confirmLogout} style={s.item} accessibilityRole="button" testID="logout">
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={[s.itemText, { color: colors.danger }]}>Sign out</Text>
        </Pressable>
      </Card>
      <Text style={s.version}>Carevaa v{Constants.expoConfig?.version || '1.0.0'}</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  name: { fontSize: 19, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13.5, color: colors.textSoft, marginTop: 3 },
  who: { fontSize: 12.5, color: colors.secondary, fontWeight: '700', marginTop: 4 },
  facts: { flexDirection: 'row', gap: 8, marginTop: 12 },
  fact: { flex: 1, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingVertical: 12, alignItems: 'center', paddingHorizontal: 4 },
  factV: { fontSize: 15, fontWeight: '800', color: colors.text },
  factK: { fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 16 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  itemText: { flex: 1, fontSize: 15.5, fontWeight: '600', color: colors.text },
  version: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginTop: 20 },
});
