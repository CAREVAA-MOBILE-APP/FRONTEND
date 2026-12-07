import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/api';
import { useApi } from '@/hooks/useApi';
import { Card, EmptyState, ErrorView, IconBox, Loading } from '@/components/ui';
import { serviceImage, VISIT_SHORT } from '@/lib/format';
import { SERVICE_ICON, visitTypesOf } from '@/lib/serviceRules';
import { colors } from '@/theme';

export default function Services() {
  const { data, error, loading, refreshing, refresh, reload } = useApi(() => api.services(), [], { refetchOnFocus: true });
  if (loading && !data) return <Loading label="Loading services…" />;
  if (error && !data) return <ErrorView error={error} onRetry={reload} />;
  return (
    <FlatList
      data={data?.services || []}
      keyExtractor={(x) => x.id}
      contentContainerStyle={s.list}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.secondary} colors={[colors.secondary]} />}
      ListEmptyComponent={<EmptyState icon="grid-outline" title="No services yet" />}
      renderItem={({ item }) => {
        const img = serviceImage(item);
        return (
          <Card onPress={() => router.push(`/service/${item.key}`)} style={{ padding: 0, overflow: 'hidden' }} testID="service-card">
            <View style={{ flexDirection: 'row' }}>
              {img ? <Image source={{ uri: img }} style={s.img} contentFit="cover" contentPosition="top" transition={150} /> : <View style={[s.img, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purpleSoft }]}><IconBox name={(SERVICE_ICON[item.key] || 'heart-outline') as any} /></View>}
              <View style={{ flex: 1, padding: 14, minWidth: 0 }}>
                <Text style={s.name} numberOfLines={1}>{item.name}</Text>
                <Text style={s.short} numberOfLines={2}>{item.short || item.desc}</Text>
                <View style={s.modes}>
                  {visitTypesOf(item).map((t) => <Text key={t} style={s.mode}>{VISIT_SHORT[t]}</Text>)}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} style={{ alignSelf: 'center', marginRight: 10 }} />
            </View>
          </Card>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  list: { padding: 16, paddingBottom: 30, width: '100%', maxWidth: 720, alignSelf: 'center' },
  img: { width: 104, minHeight: 112, height: '100%', backgroundColor: colors.mint },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  short: { fontSize: 13.5, color: colors.textSoft, marginTop: 4, lineHeight: 19 },
  modes: { flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  mode: { fontSize: 11.5, fontWeight: '700', color: colors.accent, backgroundColor: colors.purpleSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
});
