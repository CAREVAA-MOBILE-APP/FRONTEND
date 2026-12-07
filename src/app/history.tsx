import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api, type Appointment } from '@/api';
import { useApi } from '@/hooks/useApi';
import { Card, EmptyState, ErrorView, Loading, Notice } from '@/components/ui';
import { Button } from '@/components/Button';
import { fmtDate } from '@/lib/format';
import { shareVisitSummary } from '@/lib/summaryPdf';
import { colors } from '@/theme';

// "Medical Records" – the same list as the website's patient dashboard: completed visits with vitals,
// observations and prescription, each downloadable as the visit summary PDF.
export default function MedicalRecords() {
  const { data, error, loading, refreshing, refresh, reload } = useApi(() => api.appointments('past'));
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView error={error} onRetry={reload} />;
  const records = (data?.appointments || []).filter((a) => a.status === 'Completed');
  const pdf = async (a: Appointment) => {
    setBusy(a.id); setErr('');
    try { await shareVisitSummary(a); } catch (e: any) { setErr(e?.message || 'Could not create the PDF'); } finally { setBusy(null); }
  };
  return (
    <FlatList
      data={records}
      keyExtractor={(a) => a.id}
      contentContainerStyle={s.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.secondary} colors={[colors.secondary]} />}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListHeaderComponent={<>{!!err && <View style={{ marginBottom: 12 }}><Notice tone="danger" text={err} /></View>}{records.length ? <Text style={s.head}>{records.length} completed visit{records.length === 1 ? '' : 's'}</Text> : null}</>}
      ListEmptyComponent={<EmptyState icon="document-text-outline" title="No records found" text="Your prescriptions and visit summaries will appear here after your first visit." action="Book a visit" onAction={() => router.push('/book')} />}
      renderItem={({ item: a }) => {
        const v = a.visitNotes || {};
        const vitals = [v.bloodPressure && `BP ${v.bloodPressure} mmHg`, v.weight && `${v.weight} kg`].filter(Boolean).join(' · ');
        return (
          <Card testID="record-card">
            <Text style={s.title}>{a.title || a.type} · {a.provider}</Text>
            <Text style={s.date}>{fmtDate(a.scheduledAt)} · {a.code}</Text>
            {!!vitals && <Text style={s.line}><Text style={s.k}>Vitals: </Text>{vitals}</Text>}
            <Text style={s.line}><Text style={s.k}>Observations: </Text>{v.symptoms || '-'}</Text>
            <Text style={s.line}><Text style={s.k}>Prescription: </Text>{v.prescription || '-'}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <Button small variant="outline" icon="download-outline" title="Prescription PDF" loading={busy === a.id} onPress={() => pdf(a)} />
              <Button small variant="ghost" title="Details" onPress={() => router.push(`/appointment/${a.id}`)} />
            </View>
          </Card>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  list: { padding: 16, paddingBottom: 30, width: '100%', maxWidth: 720, alignSelf: 'center', flexGrow: 1 },
  head: { fontSize: 13.5, color: colors.textMuted, fontWeight: '700', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  date: { fontSize: 13, color: colors.textMuted, marginTop: 2, marginBottom: 8 },
  line: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 3 },
  k: { fontWeight: '800', color: colors.accent },
});
