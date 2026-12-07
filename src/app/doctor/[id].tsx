import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/api';
import { useApi } from '@/hooks/useApi';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Avatar, Card, ErrorView, IconBox, Loading, Row, SectionTitle } from '@/components/ui';
import { Stars } from '@/components/Stars';
import { VISIT_ICON, VISIT_LABEL, fmtDate, inr } from '@/lib/format';
import { colors } from '@/theme';

export default function DoctorProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useApi(() => Promise.all([api.provider(id), api.reviews(id).catch(() => ({ reviews: [], summary: undefined }))]), [id]);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView error={error} onRetry={reload} />;
  const [{ provider: p }, rv] = data;
  const rating = Number(p.rating);
  const langs = Array.isArray(p.languages) ? p.languages.join(', ') : p.languages;
  return (
    <Screen footer={<Button title="Book appointment" icon="calendar" onPress={() => router.push({ pathname: '/book', params: { doctorId: p.id } })} testID="doctor-book" />}>
      <Stack.Screen options={{ title: p.isDoctor ? 'Doctor profile' : 'Professional' }} />
      <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
        <Avatar name={p.name} img={p.img} size={92} />
        <Text style={s.name}>{p.name}</Text>
        <Text style={s.spec}>{p.spec || p.profession}{p.qualification ? ` · ${p.qualification}` : ''}</Text>
        <View style={s.stats}>
          <View style={s.stat}><Text style={s.statV}>{p.exp || '–'}</Text><Text style={s.statK}>Experience</Text></View>
          <View style={s.stat}><Text style={s.statV}>{Number.isFinite(rating) && rating > 0 ? rating.toFixed(1) : 'New'}</Text><Text style={s.statK}>{p.reviews ? `${p.reviews} reviews` : 'Rating'}</Text></View>
          <View style={s.stat}><Text style={s.statV}>{(p.modes || []).length}</Text><Text style={s.statK}>Visit types</Text></View>
        </View>
      </Card>

      <SectionTitle title="Consultation options" />
      <View style={{ gap: 10 }}>
        {(p.modes || []).map((m) => (
          <Card key={m.type} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <IconBox name={VISIT_ICON[m.type] as any} />
            <View style={{ flex: 1 }}>
              <Text style={s.modeT}>{VISIT_LABEL[m.type]}</Text>
              <Text style={s.modeD}>{m.hours || 'Timings confirmed by our care team'}{m.days?.length ? ` · ${m.days.join(', ')}` : ''}</Text>
            </View>
            {!!m.fee && <Text style={s.fee}>{inr(m.fee)}</Text>}
          </Card>
        ))}
        {!(p.modes || []).length && <Text style={s.muted}>Our care team will confirm the visit type and timing with you.</Text>}
      </View>

      <SectionTitle title="About" />
      <Card>
        <Row icon="location-outline" label="Location" value={p.loc} />
        <Row icon="business-outline" label="Clinic" value={[p.clinic?.name, p.clinic?.address].filter(Boolean).join(', ')} />
        <Row icon="language-outline" label="Languages" value={langs} />
        <Row icon="ribbon-outline" label="Qualification" value={p.qualification} />
        <Row icon="pricetag-outline" label="ID" value={p.code} />
        {!!p.servicesOffered?.length && (
          <View style={s.tags}>{p.servicesOffered.map((x) => <Text key={x} style={s.tag}>{x}</Text>)}</View>
        )}
        {!!(p.about || p.bio) && <Text style={s.about}>{p.about || p.bio}</Text>}
      </Card>

      <SectionTitle title={`Patient reviews${rv.reviews.length ? ` (${rv.reviews.length})` : ''}`} />
      {rv.reviews.length ? (
        <View style={{ gap: 10 }}>
          {rv.reviews.slice(0, 10).map((r) => (
            <Card key={r.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={s.modeT}>{r.patient || 'Patient'}</Text>
                <Stars value={r.rating} size={14} />
              </View>
              {!!r.comment && <Text style={s.about}>{r.comment}</Text>}
              <Text style={s.muted}>{r.date || fmtDate(r.createdAt)}</Text>
            </Card>
          ))}
        </View>
      ) : <Text style={s.muted}><Ionicons name="chatbubble-outline" size={13} /> No reviews yet.</Text>}
    </Screen>
  );
}

const s = StyleSheet.create({
  name: { fontSize: 21, fontWeight: '800', color: colors.text, marginTop: 12, textAlign: 'center' },
  spec: { fontSize: 14.5, color: colors.textSoft, marginTop: 4, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 8, marginTop: 18, alignSelf: 'stretch' },
  stat: { flex: 1, backgroundColor: colors.tint, borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  statV: { fontSize: 15.5, fontWeight: '800', color: colors.primary },
  statK: { fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
  modeT: { fontSize: 15, fontWeight: '800', color: colors.text },
  modeD: { fontSize: 13, color: colors.textSoft, marginTop: 2 },
  fee: { fontSize: 16, fontWeight: '800', color: colors.secondary },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  tag: { fontSize: 12, fontWeight: '700', color: colors.accent, backgroundColor: colors.purpleSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  about: { fontSize: 14, color: colors.textSoft, lineHeight: 20, marginTop: 10 },
  muted: { fontSize: 13, color: colors.textMuted, marginTop: 6 },
});
