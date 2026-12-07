import React from 'react';
import { Alert, FlatList, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, type AppNotification } from '@/api';
import { useApi } from '@/hooks/useApi';
import { EmptyState, ErrorView, IconBox, Loading } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { colors, radius } from '@/theme';

// website links in notifications -> app screens
function openFor(n: AppNotification) {
  const l = `${n.link || ''} ${n.type}`.toLowerCase();
  if (/appointment|booking|visit/.test(l)) router.push('/bookings');
  else if (/enquir|request/.test(l)) router.push({ pathname: '/bookings', params: { tab: 'requests' } });
}

export default function Notifications() {
  const { data, error, loading, refreshing, refresh, reload, setData } = useApi(() => api.notifications(50));
  const list = data?.notifications || [];
  const unread = list.filter((n) => !n.read).length;

  const clearAll = () => {
    const go = () => { setData((d) => (d ? { ...d, notifications: [], unread: 0 } : d)); api.clearNotifications().catch(reload); };
    if (Platform.OS === 'web') { if (!globalThis.confirm || globalThis.confirm('Clear all notifications?')) go(); return; }
    Alert.alert('Clear all notifications?', 'They will be removed from the app and the website.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: go }]);
  };
  const markAll = async () => {
    setData((d) => (d ? { ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })), unread: 0 } : d));
    api.readAllNotifications().catch(reload);
  };
  const open = (n: AppNotification) => {
    if (!n.read) {
      setData((d) => (d ? { ...d, notifications: d.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) } : d));
      api.readNotification(n.id).catch(() => {});
    }
    openFor(n);
  };

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView error={error} onRetry={reload} />;
  return (
    <>
      <Stack.Screen options={{ headerRight: list.length ? () => (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {unread > 0 && <Pressable onPress={markAll} hitSlop={10}><Text style={s.markAll}>Read all</Text></Pressable>}
          <Pressable onPress={clearAll} hitSlop={10} testID="clear-notifications"><Text style={[s.markAll, { color: colors.textMuted }]}>Clear</Text></Pressable>
        </View>
      ) : undefined }} />
      <FlatList
        data={list}
        keyExtractor={(n) => n.id}
        contentContainerStyle={s.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.secondary} colors={[colors.secondary]} />}
        ListEmptyComponent={<EmptyState icon="notifications-off-outline" title="No notifications yet" text="Booking confirmations and updates from your care team appear here." />}
        renderItem={({ item: n }) => (
          <Pressable onPress={() => open(n)} style={({ pressed }) => [s.item, !n.read && s.unread, pressed && { opacity: 0.85 }]}>
            <IconBox name={/cancel/i.test(n.title) ? 'close-circle-outline' : /confirm|complete/i.test(n.title) ? 'checkmark-circle-outline' : 'notifications-outline'} color={!n.read ? colors.secondary : colors.accent} bg={!n.read ? colors.pinkSoft : colors.purpleSoft} />
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{n.title}</Text>
              {!!n.body && <Text style={s.body}>{n.body}</Text>}
              <Text style={s.time}>{timeAgo(n.createdAt)}</Text>
            </View>
            {!n.read && <Ionicons name="ellipse" size={10} color={colors.secondary} style={{ marginTop: 4 }} />}
          </Pressable>
        )}
      />
    </>
  );
}

const s = StyleSheet.create({
  list: { padding: 16, paddingBottom: 30, width: '100%', maxWidth: 720, alignSelf: 'center', flexGrow: 1 },
  markAll: { color: colors.secondary, fontWeight: '700', fontSize: 14 },
  item: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14 },
  unread: { borderColor: '#F6C9D6', backgroundColor: '#FFFAFC' },
  title: { fontSize: 15, fontWeight: '800', color: colors.text },
  body: { fontSize: 13.5, color: colors.textSoft, marginTop: 3, lineHeight: 19 },
  time: { fontSize: 12, color: colors.textMuted, marginTop: 5 },
});
