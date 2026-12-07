import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, type VisitType } from '@/api';
import { useApi } from '@/hooks/useApi';
import { ProviderCard } from '@/components/cards';
import { Chip, EmptyState, ErrorView, Loading } from '@/components/ui';
import { Select } from '@/components/Select';
import { currentPlace } from '@/lib/location';
import { colors, radius } from '@/theme';

const TYPES: [VisitType | '', string][] = [['', 'All'], ['home', 'Home visit'], ['clinic', 'Clinic'], ['online', 'Online']];

export default function Doctors() {
  const params = useLocalSearchParams<{ q?: string; spec?: string }>();
  const { data, error, loading, refreshing, refresh, reload } = useApi(() => api.providers(), [], { refetchOnFocus: true });
  const [q, setQ] = useState(params.q || '');
  const [type, setType] = useState<VisitType | ''>('');
  const [spec, setSpec] = useState(params.spec || '');
  const [city, setCity] = useState('');
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  const list = useMemo(() => data?.providers || [], [data]);
  const specs = useMemo(() => [...new Set(list.map((p) => p.spec || p.profession || '').filter(Boolean))].sort(), [list]);
  const cities = useMemo(() => [...new Set(list.map((p) => (p.loc || '').split(',').map((x) => x.trim()).filter(Boolean)).flat())].sort(), [list]);

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter((p) => {
      const hay = [p.name, p.spec, p.profession, p.qualification, p.loc, p.clinic?.name, ...(p.servicesOffered || [])].join(' ').toLowerCase();
      if (words.some((w) => !hay.includes(w))) return false;
      if (type && !(p.modes || []).some((m) => m.type === type)) return false;
      if (spec && (p.spec || p.profession) !== spec) return false;
      if (city && !(p.loc || '').toLowerCase().includes(city.toLowerCase())) return false;
      return true;
    });
  }, [list, q, type, spec, city]);

  const nearMe = async () => {
    setLocError(''); setLocating(true);
    try {
      const place = await currentPlace();
      const match = cities.find((c) => [place.city, place.district].some((x) => x && x.toLowerCase().includes(c.toLowerCase())));
      if (match) setCity(match);
      else setLocError(`No professionals listed in ${place.city || 'your area'} yet – showing everyone.`);
    } catch (e: any) {
      setLocError(e?.message || 'Could not get your location.');
    } finally { setLocating(false); }
  };

  const filters = (
    <View style={{ gap: 10, paddingBottom: 6 }}>
      <View style={s.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Name, speciality or location" placeholderTextColor={colors.textMuted} style={s.input} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" testID="doctor-search" />
        {!!q && <Pressable onPress={() => setQ('')} hitSlop={8}><Ionicons name="close-circle" size={18} color={colors.textMuted} /></Pressable>}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {TYPES.map(([v, l]) => <Chip key={l} label={l} active={type === v} onPress={() => setType(v)} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Select value={spec} options={[{ label: 'All specialities', value: '' }, ...specs.map((x) => ({ label: x, value: x }))]} onChange={setSpec} placeholder="Speciality" icon="medkit-outline" /></View>
        <View style={{ flex: 1 }}><Select value={city} options={[{ label: 'All locations', value: '' }, ...cities.map((x) => ({ label: x, value: x }))]} onChange={setCity} placeholder="Location" icon="location-outline" searchable /></View>
      </View>
      <Pressable onPress={nearMe} style={s.near} disabled={locating} hitSlop={4}>
        <Ionicons name="navigate-outline" size={16} color={colors.accent} />
        <Text style={s.nearText}>{locating ? 'Finding your location…' : 'Use my location'}</Text>
      </Pressable>
      {!!locError && <Text style={s.locErr}>{locError}</Text>}
      <Text style={s.count}>{shown.length} professional{shown.length === 1 ? '' : 's'}</Text>
    </View>
  );

  if (loading && !data) return <Loading label="Loading professionals…" />;
  if (error && !data) return <ErrorView error={error} onRetry={reload} />;
  return (
    <FlatList
      data={shown}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <ProviderCard p={item} />}
      ListHeaderComponent={filters}
      ListEmptyComponent={<EmptyState icon="search-outline" title="No professionals found" text="Try another name, speciality or location." action="Clear filters" onAction={() => { setQ(''); setType(''); setSpec(''); setCity(''); }} />}
      contentContainerStyle={s.list}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.secondary} colors={[colors.secondary]} />}
    />
  );
}

const s = StyleSheet.create({
  list: { padding: 16, paddingBottom: 30, width: '100%', maxWidth: 720, alignSelf: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, minHeight: 50, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, fontSize: 15.5, color: colors.text, paddingVertical: 10 },
  near: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: -6 },
  nearText: { color: colors.accent, fontWeight: '700', fontSize: 13.5 },
  locErr: { color: colors.warning, fontSize: 12.5 },
  count: { color: colors.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 4 },
});
