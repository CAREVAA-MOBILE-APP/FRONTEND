import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, type Appointment, type Provider, type Service } from '@/api';
import { useAuth } from '@/auth/AuthContext';
import { AppointmentCard, ProviderCard } from '@/components/cards';
import { Card, IconBox, Notice, SectionTitle } from '@/components/ui';
import { Button } from '@/components/Button';
import { syncReminders, remindersAllowed } from '@/lib/notifications';
import { SERVICE_ICON } from '@/lib/serviceRules';
import { fmtDate } from '@/lib/format';
import { colors, gradients, radius } from '@/theme';

const QUICK: [keyof typeof Ionicons.glyphMap, string, string, string, string][] = [
  ['calendar', 'Book', 'now', '/book', colors.secondary],
  ['medkit', 'Find', 'doctors', '/doctors', colors.accent],
  ['calendar-number', 'My', 'bookings', '/bookings', colors.primary],
  ['document-text', 'Medical', 'records', '/history', colors.success],
];

export default function Home() {
  const { user, refresh: refreshMe } = useAuth();
  const [upcoming, setUpcoming] = useState<Appointment[] | null>(null);
  const [past, setPast] = useState<Appointment[] | null>(null);
  const [providers, setProviders] = useState<Provider[] | null>(null);
  const [services, setServices] = useState<Service[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [a, p, sv, n, pa] = await Promise.allSettled([api.appointments('upcoming'), api.providers(), api.services(), api.notifications(20), api.appointments('past')]);
    if (pa.status === 'fulfilled') setPast(pa.value.appointments);
    if (a.status === 'fulfilled') { setUpcoming(a.value.appointments); syncReminders(a.value.appointments).catch(() => {}); }
    if (p.status === 'fulfilled') setProviders(p.value.providers);
    if (sv.status === 'fulfilled') setServices(sv.value.services);
    if (n.status === 'fulfilled') setUnread(n.value.unread ?? n.value.notifications.filter((x) => !x.read).length);
    const failed = [a, p, sv].find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    setError(failed ? failed.reason?.message || 'Could not load everything.' : null);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  // ask once for permission to show appointment reminders
  useFocusEffect(useCallback(() => { remindersAllowed(true).catch(() => {}); }, []));

  const onRefresh = async () => { setRefreshing(true); await Promise.allSettled([load(), refreshMe()]); setRefreshing(false); };
  const first = (user?.name || '').split(' ')[0];
  const incomplete = !user?.phone || !user?.pincode || user?.age === undefined || user?.age === null || !user?.gender;
  const next = upcoming?.[0];
  // same "Recent vitals" as the website dashboard: latest completed visit with BP / weight
  const completed = (past || []).filter((x) => x.status === 'Completed');
  const vitals = completed.find((x) => x.visitNotes?.bloodPressure || x.visitNotes?.weight);
  const bp = vitals?.visitNotes?.bloodPressure;
  const bpStatus = (() => { const [sy, di] = String(bp || '').split('/').map(Number); if (!sy || !di) return null; if (sy < 90 || di < 60) return 'Low'; if (sy <= 129 && di <= 84) return 'Normal'; return 'High'; })();
  const top = (providers || []).slice().sort((x, y) => (Number(y.rating) || 0) - (Number(x.rating) || 0)).slice(0, 8);

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" colors={[colors.secondary]} />} contentContainerStyle={{ paddingBottom: 30 }}>
        <LinearGradient colors={gradients.deep} style={s.hero}>
          <SafeAreaView edges={['top']}>
            <View style={s.inner}>
              <View style={s.top}>
                <View style={{ flex: 1 }}>
                  <Text style={s.hello}>Hello{first ? `, ${first}` : ''} 👋</Text>
                  <Text style={s.heroSub}>How can we care for you today?</Text>
                </View>
                <Pressable onPress={() => router.push('/notifications')} style={s.bell} accessibilityLabel={`Notifications${unread ? `, ${unread} unread` : ''}`} hitSlop={6}>
                  <Ionicons name="notifications-outline" size={22} color="#fff" />
                  {unread > 0 && <View style={s.dot}><Text style={s.dotText}>{unread > 9 ? '9+' : unread}</Text></View>}
                </Pressable>
              </View>
              <Pressable onPress={() => router.push('/doctors')} style={s.search} accessibilityRole="search" testID="home-search">
                <Ionicons name="search" size={18} color={colors.textMuted} />
                <Text style={s.searchText}>Search doctors, specialities, city…</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={[s.inner, { paddingHorizontal: 16 }]}>
          <View style={s.quick}>
            {QUICK.map(([icon, a, b, href, color]) => (
              <Pressable key={href} onPress={() => router.push(href as any)} style={({ pressed }) => [s.q, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel={`${a} ${b}`}>
                <IconBox name={icon} color="#fff" bg={color} size={46} />
                <Text style={s.qText} numberOfLines={2}>{a}{'\n'}{b}</Text>
              </Pressable>
            ))}
          </View>

          {incomplete && (
            <Card onPress={() => router.push('/profile-edit')} style={{ marginTop: 16, borderColor: colors.pinkSoft, backgroundColor: '#FFF8FA' }}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <IconBox name="person-add-outline" color={colors.secondary} bg={colors.pinkSoft} />
                <View style={{ flex: 1 }}>
                  <Text style={s.cardT}>Complete your profile</Text>
                  <Text style={s.cardD}>Add mobile number, age, gender and PIN code for faster bookings.</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.secondary} />
              </View>
            </Card>
          )}
          {!!error && <View style={{ marginTop: 16 }}><Notice tone="warning" text={error} /></View>}

          <SectionTitle title="Your next appointment" action={upcoming?.length ? 'See all' : undefined} onAction={() => router.push('/bookings')} />
          {next ? <AppointmentCard a={next} /> : upcoming ? (
            <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
              <IconBox name="calendar-clear-outline" color={colors.secondary} bg={colors.pinkSoft} size={52} />
              <Text style={[s.cardT, { marginTop: 10 }]}>No upcoming appointments</Text>
              <Text style={[s.cardD, { textAlign: 'center' }]}>Book a home visit, clinic visit or online consultation.</Text>
              <Button title="Book now" icon="add" small onPress={() => router.push('/book')} style={{ marginTop: 12 }} testID="home-book" />
            </Card>
          ) : <Card><Text style={s.cardD}>Loading…</Text></Card>}

          <SectionTitle title="Recent vitals" action={completed.length ? 'Records' : undefined} onAction={() => router.push('/history')} />
          <View style={s.vitals}>
            <View style={[s.vital, { backgroundColor: colors.infoSoft }]}>
              <Text style={s.vitalK}>BLOOD PRESSURE</Text>
              <Text style={[s.vitalV, { color: colors.info }]}>{bp || '--'}</Text>
              <Text style={s.vitalS}>{bpStatus ? `${bpStatus}${bpStatus === 'Normal' ? ' range' : ''}` : 'Recorded at your visits'}</Text>
            </View>
            <View style={[s.vital, { backgroundColor: colors.warningSoft }]}>
              <Text style={s.vitalK}>WEIGHT</Text>
              <Text style={[s.vitalV, { color: colors.warning }]}>{vitals?.visitNotes?.weight ? `${vitals.visitNotes.weight} kg` : '--'}</Text>
              <Text style={s.vitalS}>{vitals ? `Last checked ${fmtDate(vitals.visitNotes?.completedAt || vitals.scheduledAt, { day: 'numeric', month: 'short' })}` : 'Recorded at your visits'}</Text>
            </View>
          </View>
          <View style={[s.vitals, { marginTop: 10 }]}>
            {([['Upcoming', upcoming?.length ?? 0], ['Completed', completed.length], ['Total visits', (upcoming?.length ?? 0) + (past?.length ?? 0)]] as const).map(([k, v]) => (
              <View key={k} style={s.stat}><Text style={s.statV}>{v}</Text><Text style={s.statK}>{k}</Text></View>
            ))}
          </View>

          {!!services?.length && (
            <>
              <SectionTitle title="Services" action="View all" onAction={() => router.push('/services')} />
              <View style={s.svcGrid}>
                {services.slice(0, 6).map((sv) => (
                  <Pressable key={sv.id} onPress={() => router.push(`/service/${sv.key}`)} style={({ pressed }) => [s.svc, pressed && { borderColor: colors.secondary }]}>
                    <IconBox name={(SERVICE_ICON[sv.key] || 'heart-outline') as any} />
                    <Text style={s.svcText} numberOfLines={2}>{sv.name}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>

        {!!top.length && (
          <>
            <View style={[s.inner, { paddingHorizontal: 16 }]}><SectionTitle title="Top professionals" action="See all" onAction={() => router.push('/doctors')} /></View>
            <FlatList horizontal data={top} keyExtractor={(p) => p.id} renderItem={({ item }) => <ProviderCard p={item} compact />} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} showsHorizontalScrollIndicator={false} />
          </>
        )}

        <View style={[s.inner, { paddingHorizontal: 16 }]}>
          <Card onPress={() => router.push('/help')} style={{ marginTop: 22 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <IconBox name="headset-outline" />
              <View style={{ flex: 1 }}><Text style={s.cardT}>Need help?</Text><Text style={s.cardD}>Call or WhatsApp the Carevaa care team.</Text></View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </View>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { paddingHorizontal: 16, paddingBottom: 42, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', paddingTop: 14 },
  hello: { color: '#fff', fontSize: 24, fontWeight: '800' },
  heroSub: { color: colors.onDeep, fontSize: 14.5, marginTop: 4 },
  bell: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 5, right: 5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: radius.md, minHeight: 50, paddingHorizontal: 14, marginTop: 18 },
  searchText: { color: colors.textMuted, fontSize: 15, flex: 1 },
  quick: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: radius.lg, padding: 14, marginTop: -18, borderWidth: 1, borderColor: colors.border, gap: 6 },
  q: { alignItems: 'center', flex: 1, gap: 8 },
  qText: { fontSize: 12, fontWeight: '700', color: colors.text, textAlign: 'center', lineHeight: 15 },
  cardT: { fontSize: 15.5, fontWeight: '800', color: colors.text },
  cardD: { fontSize: 13.5, color: colors.textSoft, marginTop: 3, lineHeight: 19 },
  vitals: { flexDirection: 'row', gap: 10 },
  vital: { flex: 1, borderRadius: radius.lg, padding: 14 },
  vitalK: { fontSize: 11, fontWeight: '800', color: colors.textSoft, letterSpacing: 0.5 },
  vitalV: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  vitalS: { fontSize: 11.5, color: colors.textSoft, marginTop: 4 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 10, alignItems: 'center' },
  statV: { fontSize: 18, fontWeight: '800', color: colors.primary },
  statK: { fontSize: 11, fontWeight: '700', color: colors.textMuted, marginTop: 2 },
  svcGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  svc: { width: '30%', flexGrow: 1, backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, alignItems: 'center', gap: 8, minHeight: 104 },
  svcText: { fontSize: 11.5, fontWeight: '700', color: colors.text, textAlign: 'center' },
});
