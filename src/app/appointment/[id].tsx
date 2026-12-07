import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/api';
import { useApi } from '@/hooks/useApi';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Stars } from '@/components/Stars';
import { Avatar, Badge, Card, ErrorView, Loading, Notice, Row, SectionTitle } from '@/components/ui';
import { fmtDate, fmtTime, inr, STATUS_TEXT, PAY_TEXT } from '@/lib/format';
import { shareVisitSummary } from '@/lib/summaryPdf';
import { colors } from '@/theme';

const confirm = (title: string, msg: string, ok: string) => new Promise<boolean>((res) => {
  if (Platform.OS === 'web') { res(globalThis.confirm ? globalThis.confirm(`${title}\n\n${msg}`) : true); return; }
  Alert.alert(title, msg, [{ text: 'Keep it', style: 'cancel', onPress: () => res(false) }, { text: ok, style: 'destructive', onPress: () => res(true) }]);
});

export default function AppointmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload, setData } = useApi(() => api.appointment(id), [id]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [now] = useState(() => Date.now());
  const [pdfBusy, setPdfBusy] = useState(false);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView error={error} onRetry={reload} />;
  const a = data.appointment;
  const pdf = async () => {
    setPdfBusy(true);
    try { await shareVisitSummary(a); } catch (e: any) { setMsg({ tone: 'danger', text: e?.message || 'Could not create the PDF' }); } finally { setPdfBusy(false); }
  };
  const canCancel = ['Waiting', 'Confirmed'].includes(a.status) && new Date(a.scheduledAt).getTime() > now;
  const canReview = a.status === 'Completed' && !a.reviewed && !!a.providerId;
  const notes = a.visitNotes;

  const cancel = async () => {
    if (!(await confirm('Cancel appointment?', `Token ${a.code} on ${fmtDate(a.scheduledAt)} will be cancelled.`, 'Cancel appointment'))) return;
    setBusy(true); setMsg(null);
    try {
      const r = await api.cancelAppointment(a.id);
      setData({ appointment: { ...a, status: 'Cancelled' } });
      api.appointment(a.id).then(setData).catch(() => {});
      setMsg({ tone: 'success', text: r.message || 'Your appointment has been cancelled.' });
    } catch (e: any) { setMsg({ tone: 'danger', text: e.message }); } finally { setBusy(false); }
  };
  const review = async () => {
    if (!rating) { setMsg({ tone: 'danger', text: 'Please choose a star rating.' }); return; }
    setBusy(true); setMsg(null);
    try {
      await api.review(a.id, rating, comment.trim());
      setData({ appointment: { ...a, reviewed: true } });
      setMsg({ tone: 'success', text: 'Thank you for your review!' });
    } catch (e: any) { setMsg({ tone: 'danger', text: e.message }); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <Card style={{ alignItems: 'center' }}>
        <Badge label={STATUS_TEXT[a.status] || a.status} tone={a.status} />
        <Text style={s.tLabel}>TOKEN NUMBER</Text>
        <Text style={s.token} selectable testID="appt-token">{a.code}</Text>
        <Text style={s.when}>{fmtDate(a.scheduledAt, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text>
        <Text style={s.time}>{a.timeSlot || fmtTime(a.scheduledAt)}</Text>
      </Card>
      {msg && <View style={{ marginTop: 12 }}><Notice tone={msg.tone} text={msg.text} /></View>}
      {a.status === 'Waiting' && <View style={{ marginTop: 12 }}><Notice tone="warning" text="Waiting for the professional to confirm. You will be notified." /></View>}

      <Card style={{ marginTop: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }} onPress={a.providerId ? () => router.push(`/doctor/${a.providerId}`) : undefined}>
        <Avatar name={a.provider} img={a.providerImg} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={s.pName}>{a.provider || 'Carevaa professional'}</Text>
          <Text style={s.pSpec}>{a.specialization}</Text>
        </View>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Row icon="medkit-outline" label="Type" value={a.type} />
        <Row icon="location-outline" label="Location" value={a.location} />
        <Row icon="hourglass-outline" label="Duration" value={a.duration} />
        <Row icon="cash-outline" label="Fee" value={a.fee ? inr(a.fee) : undefined} />
        <Row icon="card-outline" label="Payment" value={PAY_TEXT[a.paymentStatus || ''] || a.paymentStatus || a.payment} />
        <Row icon="refresh-outline" label="Rescheduled" value={a.rescheduled ? 'Yes' : undefined} />
        <Row icon="chatbox-outline" label="Reason" value={a.reason} />
      </Card>

      {notes && Object.values(notes).some(Boolean) && (
        <>
          <SectionTitle title="Visit notes" />
          <Card>
            <Row icon="pulse-outline" label="Blood pressure" value={notes.bloodPressure ? `${notes.bloodPressure} mmHg` : undefined} />
            <Row icon="barbell-outline" label="Weight" value={notes.weight ? `${notes.weight} kg` : undefined} />
            <Row icon="document-text-outline" label="Observations" value={notes.symptoms} />
            <Row icon="medical-outline" label="Prescription" value={notes.prescription} />
          </Card>
        </>
      )}

      {canReview && (
        <>
          <SectionTitle title="Rate your visit" />
          <Card>
            <Stars value={rating} size={32} onChange={setRating} />
            <Input value={comment} onChangeText={setComment} placeholder="Tell others about your experience (optional)" multiline style={{ marginTop: 6 }} />
            <Button title="Submit review" onPress={review} loading={busy} testID="review-submit" />
          </Card>
        </>
      )}

      {a.status === 'Completed' && a.reviewed && <View style={{ marginTop: 12 }}><Notice tone="success" text="You rated this visit. Thank you for your feedback!" /></View>}

      <View style={{ gap: 10, marginTop: 20 }}>
        {canCancel && <Button title="Cancel appointment" variant="danger" icon="close-circle-outline" onPress={cancel} loading={busy && !canReview} testID="appt-cancel" />}
        {a.status === 'Completed' && <Button title="Visit summary & prescription (PDF)" variant="outline" icon="download-outline" loading={pdfBusy} onPress={pdf} testID="appt-pdf" />}
        {!!a.providerId && <Button title="Book again" variant="outline" icon="repeat" onPress={() => router.push({ pathname: '/book', params: { doctorId: a.providerId! } })} />}
        <Button title="Call Carevaa support" variant="ghost" icon="call-outline" onPress={() => router.push('/help')} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  tLabel: { fontSize: 11.5, fontWeight: '800', letterSpacing: 1.4, color: colors.textMuted, marginTop: 12 },
  token: { fontSize: 28, fontWeight: '800', color: colors.secondary, marginTop: 4 },
  when: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 10, textAlign: 'center' },
  time: { fontSize: 14, color: colors.textSoft, marginTop: 2 },
  pName: { fontSize: 16, fontWeight: '800', color: colors.text },
  pSpec: { fontSize: 13.5, color: colors.textSoft, marginTop: 2 },
});
