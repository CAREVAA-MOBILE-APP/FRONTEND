import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, type Appointment, type Enquiry } from '@/api';
import { AppointmentCard, RequestCard } from '@/components/cards';
import { EmptyState, ErrorView, Loading } from '@/components/ui';
import { Button } from '@/components/Button';
import { syncReminders } from '@/lib/notifications';
import { colors, radius } from '@/theme';

type Tab = 'upcoming' | 'past' | 'requests';
const TABS: [Tab, string][] = [['upcoming', 'Upcoming'], ['past', 'Previous'], ['requests', 'Requests']];

export default function Bookings() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab && TABS.some(([t]) => t === params.tab) ? params.tab : 'upcoming');
  const [data, setData] = useState<{ upcoming?: Appointment[]; past?: Appointment[]; requests?: Enquiry[] }>({});
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [u, p, r] = await Promise.all([api.appointments('upcoming'), api.appointments('past'), api.myRequests()]);
      setData({ upcoming: u.appointments, past: p.appointments, requests: r.enquiries });
      setError(null);
      syncReminders(u.appointments).catch(() => {});
    } catch (e) { setError(e); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const loaded = data.upcoming !== undefined;
  const items: any[] = (tab === 'requests' ? data.requests : data[tab]) || [];
  const count = (t: Tab) => (t === 'requests' ? data.requests : data[t])?.length;

  return (
    <View style={{ flex: 1 }}>
      <View style={s.segWrap}>
        <View style={s.seg}>
          {TABS.map(([t, l]) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.segBtn, tab === t && s.segOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} testID={`tab-${t}`}>
              <Text style={[s.segText, tab === t && { color: '#fff' }]}>{l}{count(t) ? ` (${count(t)})` : ''}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {!loaded && !error ? <Loading /> : !loaded && error ? <ErrorView error={error} onRetry={load} /> : (
        <FlatList
          data={items}
          keyExtractor={(x) => x.id}
          renderItem={({ item }) => (tab === 'requests' ? <RequestCard e={item} /> : <AppointmentCard a={item} />)}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          contentContainerStyle={s.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.secondary} colors={[colors.secondary]} />}
          ListHeaderComponent={tab === 'requests' ? (
            <View style={{ marginBottom: 12, gap: 10 }}>
              <Text style={s.help}>Requests are handled by a Carevaa care advisor, who calls you to confirm and assigns a professional.</Text>
              <Button title="New request – call me back" icon="add" variant="soft" small onPress={() => router.push('/callback')} testID="new-request" />
            </View>
          ) : undefined}
          ListEmptyComponent={
            tab === 'upcoming' ? <EmptyState title="No upcoming appointments" text="Your confirmed appointments and their token numbers appear here." action="Book an appointment" onAction={() => router.push('/book')} />
              : tab === 'past' ? <EmptyState icon="time-outline" title="No previous appointments" text="Completed and cancelled appointments will show here." />
                : <EmptyState icon="document-text-outline" title="No requests" text="Bookings sent to our care team (without a fixed slot) appear here." action="Book a service" onAction={() => router.push('/services')} />
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  segWrap: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 6, width: '100%', maxWidth: 720, alignSelf: 'center' },
  seg: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: radius.md, padding: 4, borderWidth: 1, borderColor: colors.border },
  segBtn: { flex: 1, minHeight: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.primary },
  segText: { fontSize: 13.5, fontWeight: '700', color: colors.textSoft },
  list: { padding: 16, paddingBottom: 30, width: '100%', maxWidth: 720, alignSelf: 'center', flexGrow: 1 },
  help: { fontSize: 13, color: colors.textSoft, lineHeight: 18 },
});
