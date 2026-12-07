import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/api';
import { useApi } from '@/hooks/useApi';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/Button';
import { ProviderCard } from '@/components/cards';
import { Card, ErrorView, Loading, SectionTitle } from '@/components/ui';
import { VISIT_ICON, VISIT_LABEL, serviceImage } from '@/lib/format';
import { dutyHoursOf, providersForService, visitTypesOf } from '@/lib/serviceRules';
import { colors, radius } from '@/theme';

export default function ServiceDetail() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { data, error, loading, reload } = useApi(() => Promise.all([api.services(), api.providers().catch(() => ({ providers: [] }))]), [key]);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView error={error} onRetry={reload} />;
  const svc = data[0].services.find((x) => x.key === key);
  if (!svc) return <ErrorView error={new Error('This service is no longer offered.')} />;
  const types = visitTypesOf(svc);
  const duty = dutyHoursOf(svc);
  const pros = providersForService(data[1].providers, svc);
  const img = serviceImage(svc);
  return (
    <Screen footer={<Button title={`Book ${svc.name}`} icon="calendar" onPress={() => router.push({ pathname: '/book', params: { service: svc.name } })} testID="service-book" />}>
      <Stack.Screen options={{ title: svc.name }} />
      {img && <HeroImage uri={img} />}
      <Text style={s.name}>{svc.name}</Text>
      {!!svc.short && <Text style={s.short}>{svc.short}</Text>}
      {!!svc.desc && <Text style={s.desc}>{svc.desc}</Text>}

      <Card style={{ marginTop: 16, backgroundColor: colors.deep, borderColor: colors.deep }}>
        <Text style={s.glance}>HOW YOU CAN BOOK</Text>
        <View style={{ gap: 8, marginTop: 10 }}>
          {types.map((t) => (
            <View key={t} style={s.type}><Ionicons name={VISIT_ICON[t] as any} size={17} color={colors.onDeep} /><Text style={s.typeText}>{VISIT_LABEL[t]}</Text></View>
          ))}
        </View>
        {types.length < 3 && <Text style={s.only}>{svc.name} is available as {types.map((t) => VISIT_LABEL[t].toLowerCase()).join(' or ')} only.</Text>}
        {!!duty.length && (
          <>
            <Text style={[s.glance, { marginTop: 16 }]}>DUTY HOURS</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>{duty.map((h) => <Text key={h} style={s.duty}>{h.replace(' Hours', ' hrs')}</Text>)}</View>
          </>
        )}
      </Card>

      <SectionTitle title={pros.length ? `Professionals for ${svc.name}` : 'Professionals'} />
      {pros.length ? <View style={{ gap: 12 }}>{pros.map((p) => <ProviderCard key={p.id} p={p} />)}</View>
        : <Text style={s.desc}>Book this service and a Carevaa care advisor will assign a verified professional near you.</Text>}
    </Screen>
  );
}

// Shows the whole photo: the frame takes the picture's own shape (kept between portrait 4:5 and wide 2:1)
function HeroImage({ uri }: { uri: string }) {
  const [ratio, setRatio] = useState(4 / 3);
  return (
    <Image
      source={{ uri }}
      style={[s.img, { aspectRatio: ratio }]}
      contentFit="contain"
      transition={150}
      onLoad={(e) => { const { width, height } = e.source; if (width && height) setRatio(Math.min(2, Math.max(0.8, width / height))); }}
      accessibilityIgnoresInvertColors
    />
  );
}

const s = StyleSheet.create({
  img: { width: '100%', borderRadius: radius.lg, backgroundColor: colors.mint, marginBottom: 14, overflow: 'hidden' },
  name: { fontSize: 24, fontWeight: '800', color: colors.text },
  short: { fontSize: 15, color: colors.secondary, fontWeight: '700', marginTop: 4 },
  desc: { fontSize: 14.5, color: colors.textSoft, lineHeight: 21, marginTop: 10 },
  glance: { color: colors.onDeep, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.4 },
  type: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 12 },
  typeText: { color: '#fff', fontWeight: '700', fontSize: 14.5 },
  only: { color: 'rgba(255,255,255,0.6)', fontSize: 12.5, marginTop: 8 },
  duty: { flex: 1, textAlign: 'center', color: '#fff', fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingVertical: 10, overflow: 'hidden' },
});
