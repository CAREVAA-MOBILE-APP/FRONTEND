import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/api';
import { useApi } from '@/hooks/useApi';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Badge, Card, ErrorView, Loading, Notice, Row, SectionTitle } from '@/components/ui';
import { fmtDate, fmtTime, REQUEST_TEXT } from '@/lib/format';
import { colors } from '@/theme';

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // the patient's own requests (GET /enquiries/mine) – the same list the website dashboard shows
  const { data, error, loading, reload, setData } = useApi(async () => {
    const [r, up, past] = await Promise.all([api.myRequests(), api.appointments('upcoming').catch(() => ({ appointments: [] })), api.appointments('past').catch(() => ({ appointments: [] }))]);
    const e = r.enquiries.find((x) => x.id === id);
    if (!e) throw new Error('This request could not be found.');
    const appt = e.appointmentCode ? [...up.appointments, ...past.appointments].find((a) => a.code === e.appointmentCode) : undefined;
    return { e, apptId: appt?.id };
  }, [id]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView error={error} onRetry={reload} />;
  const { e, apptId } = data;
  const canCancel = !['Converted', 'Closed'].includes(e.status);

  const doCancel = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await api.cancelRequest(e.id);
      setData({ e: r.enquiry || { ...e, status: 'Closed' }, apptId });
      setMsg({ tone: 'success', text: 'Your request has been cancelled.' });
    } catch (err: any) { setMsg({ tone: 'danger', text: err.message }); } finally { setBusy(false); }
  };
  const cancel = () => {
    if (Platform.OS === 'web') { if (!globalThis.confirm || globalThis.confirm('Cancel this request?')) doCancel(); return; }
    Alert.alert('Cancel request?', `Request ${e.code} will be cancelled.`, [{ text: 'Keep it', style: 'cancel' }, { text: 'Cancel request', style: 'destructive', onPress: doCancel }]);
  };

  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={s.code} selectable>{e.code}</Text>
          <Badge label={REQUEST_TEXT[e.status] || e.status} tone={e.status} />
        </View>
        {!!e.statusText && <Text style={s.status}>{e.statusText}</Text>}
      </Card>
      {msg && <View style={{ marginTop: 12 }}><Notice tone={msg.tone} text={msg.text} /></View>}
      <Card style={{ marginTop: 12 }}>
        <Row icon="medkit-outline" label="Service" value={e.service} />
        <Row icon="person-outline" label="Professional" value={e.provider || e.requestedProvider} />
        <Row icon="home-outline" label="Type" value={e.visitTypeLabel} />
        <Row icon="timer-outline" label="Duty hours" value={e.dutyHours} />
        <Row icon="flask-outline" label="Tests" value={e.labTests?.join(', ')} />
        <Row icon="calendar-outline" label="Preferred" value={[e.preferredDateLabel || (e.preferredDate ? fmtDate(e.preferredDate) : ''), e.preferredTime].filter(Boolean).join(' · ')} />
        <Row icon="location-outline" label="Address" value={[e.address, e.city, e.pincode].filter(Boolean).join(', ')} />
        <Row icon="ticket-outline" label="Appointment" value={e.appointmentCode} />
      </Card>
      {!!e.timeline?.length && (
        <>
          <SectionTitle title="Progress" />
          <Card>
            {e.timeline.map((t, i) => (
              <View key={i} style={s.tl}>
                <View style={[s.dot, i === e.timeline!.length - 1 && { backgroundColor: colors.secondary }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.tlT}>{t.status}</Text>
                  {!!t.note && <Text style={s.tlN}>{t.note}</Text>}
                  <Text style={s.tlD}>{fmtDate(t.at, { day: 'numeric', month: 'short' })}, {fmtTime(t.at)}</Text>
                </View>
              </View>
            ))}
          </Card>
        </>
      )}
      <View style={{ gap: 10, marginTop: 20 }}>
        {apptId && <Button title="View appointment" icon="ticket-outline" onPress={() => router.push(`/appointment/${apptId}`)} />}
        {canCancel && <Button title="Cancel request" variant="danger" icon="close-circle-outline" onPress={cancel} loading={busy} testID="req-cancel" />}
        <Button title="Contact support" variant="ghost" icon="call-outline" onPress={() => router.push('/help')} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  code: { fontSize: 20, fontWeight: '800', color: colors.secondary },
  status: { fontSize: 14, color: colors.textSoft, marginTop: 8, lineHeight: 20 },
  tl: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.borderStrong, marginTop: 4 },
  tlT: { fontSize: 14.5, fontWeight: '800', color: colors.text },
  tlN: { fontSize: 13.5, color: colors.textSoft, marginTop: 2, lineHeight: 19 },
  tlD: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
});
