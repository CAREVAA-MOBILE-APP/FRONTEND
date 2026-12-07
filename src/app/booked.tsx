import React from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Card, Notice } from '@/components/ui';
import { getLastBooking } from '@/lib/bookingStore';
import { VISIT_LABEL, fmtDate, fmtTime } from '@/lib/format';
import { colors } from '@/theme';

export default function Booked() {
  const b = getLastBooking();
  if (!b) {
    return (
      <Screen>
        <Notice text="Your bookings are listed under Bookings." />
        <Button title="Go to my bookings" onPress={() => router.replace('/bookings')} style={{ marginTop: 16 }} />
      </Screen>
    );
  }
  const appt = b.appointment;
  const token = appt?.code || b.enquiry.code;
  const share = () => Share.share({ message: `Carevaa ${appt ? 'appointment' : 'request'} ${token}${appt ? ` – ${VISIT_LABEL[appt.consultationType]}${b.providerName ? ` with ${b.providerName}` : ''} on ${fmtDate(appt.scheduledAt)} at ${appt.timeSlot || fmtTime(appt.scheduledAt)}` : ''}` }).catch(() => {});
  return (
    <Screen footer={
      <View style={{ gap: 10 }}>
        <Button title={appt ? 'View my appointments' : 'Track my request'} onPress={() => router.replace({ pathname: '/bookings', params: { tab: appt ? 'upcoming' : 'requests' } })} testID="booked-view" />
        <Button title="Back to home" variant="outline" onPress={() => router.replace('/home')} />
      </View>
    }>
      <View style={{ alignItems: 'center', marginTop: 10 }}>
        <View style={s.tick}><Ionicons name={appt ? 'checkmark' : 'paper-plane'} size={44} color="#fff" /></View>
        <Text style={s.title}>{b.duplicate ? 'Already received' : appt ? 'Appointment booked' : 'Request sent'}</Text>
        <Text style={s.sub}>{b.message}</Text>
      </View>
      <Card style={{ marginTop: 22, alignItems: 'center' }}>
        <Text style={s.tLabel}>{appt ? 'YOUR TOKEN NUMBER' : 'YOUR REQUEST ID'}</Text>
        <Text style={s.token} testID="booking-token" selectable>{token}</Text>
        {appt && <Text style={s.small}>Request {b.enquiry.code}</Text>}
      </Card>
      {appt ? (
        <Card style={{ marginTop: 12 }}>
          {([
            ['calendar-outline', fmtDate(appt.scheduledAt, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })],
            ['time-outline', appt.timeSlot || fmtTime(appt.scheduledAt)],
            ['medkit-outline', `${VISIT_LABEL[appt.consultationType]}${b.providerName ? ` with ${b.providerName}` : ''}`],
            ['location-outline', appt.location || ''],
          ] as const).filter(([, v]) => v).map(([icon, v]) => (
            <View key={icon} style={s.row}><Ionicons name={icon} size={18} color={colors.accent} /><Text style={s.rowText}>{v}</Text></View>
          ))}
        </Card>
      ) : (
        <View style={{ marginTop: 12 }}><Notice text="A Carevaa care advisor will call you shortly to confirm the time and the professional. You will get a notification when it is confirmed." /></View>
      )}
      <Button title="Share details" icon="share-social-outline" variant="ghost" onPress={share} style={{ alignSelf: 'center', marginTop: 12 }} />
    </Screen>
  );
}

const s = StyleSheet.create({
  tick: { width: 86, height: 86, borderRadius: 43, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: 16, textAlign: 'center' },
  sub: { fontSize: 14.5, color: colors.textSoft, marginTop: 6, textAlign: 'center', lineHeight: 21, maxWidth: 420 },
  tLabel: { fontSize: 11.5, fontWeight: '800', letterSpacing: 1.4, color: colors.textMuted },
  token: { fontSize: 30, fontWeight: '800', color: colors.secondary, marginTop: 6, letterSpacing: 1 },
  small: { fontSize: 12.5, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 8 },
  rowText: { flex: 1, fontSize: 14.5, color: colors.text, fontWeight: '600' },
});
