import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Appointment, Enquiry, Provider } from '@/api';
import { colors } from '@/theme';
import { VISIT_ICON, VISIT_SHORT, fmtDate, fmtTime, inr, STATUS_TEXT, REQUEST_TYPE, PAY_TEXT } from '@/lib/format';
import { Avatar, Badge, Card } from './ui';

export function ProviderCard({ p, compact }: { p: Provider; compact?: boolean }) {
  const modes = p.modes || [];
  const minFee = modes.map((m) => m.fee).filter((f): f is number => !!f).sort((a, b) => a - b)[0];
  const rating = typeof p.rating === 'number' ? p.rating : Number(p.rating);
  return (
    <Card onPress={() => router.push(`/doctor/${p.id}`)} style={compact ? { width: 260 } : undefined} testID="provider-card">
      <View style={c.row}>
        <Avatar name={p.name} img={p.img} size={compact ? 52 : 60} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={c.name} numberOfLines={1}>{p.name}</Text>
          <Text style={c.spec} numberOfLines={1}>{p.spec || p.profession}{p.qualification ? ` · ${p.qualification}` : ''}</Text>
          <View style={c.meta}>
            {!!p.exp && <Text style={c.metaText}><Ionicons name="briefcase-outline" size={12} /> {p.exp}</Text>}
            {Number.isFinite(rating) && rating > 0
              ? <Text style={c.metaText}><Ionicons name="star" size={12} color="#F5A524" /> {rating.toFixed(1)}{p.reviews ? ` (${p.reviews})` : ''}</Text>
              : <Text style={c.metaText}><Ionicons name="sparkles-outline" size={12} /> New</Text>}
          </View>
        </View>
      </View>
      {!!p.loc && <Text style={c.loc} numberOfLines={1}><Ionicons name="location-outline" size={13} color={colors.accent} /> {p.loc}</Text>}
      <View style={c.foot}>
        <View style={c.modes}>
          {modes.map((m) => (
            <View key={m.type} style={c.mode}><Ionicons name={VISIT_ICON[m.type] as any} size={12} color={colors.accent} /><Text style={c.modeText}>{VISIT_SHORT[m.type]}</Text></View>
          ))}
        </View>
        {!!minFee && <Text style={c.fee}>from {inr(minFee)}</Text>}
      </View>
    </Card>
  );
}

export function AppointmentCard({ a }: { a: Appointment }) {
  return (
    <Card onPress={() => router.push(`/appointment/${a.id}`)} testID="appointment-card">
      <View style={c.row}>
        <View style={c.date}>
          <Text style={c.dateDay}>{fmtDate(a.scheduledAt, { day: 'numeric' })}</Text>
          <Text style={c.dateMon}>{fmtDate(a.scheduledAt, { month: 'short' })}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={c.name} numberOfLines={1}>{a.provider || 'Carevaa professional'}</Text>
          <Text style={c.spec} numberOfLines={1}>{a.specialization || a.type}</Text>
          <Text style={c.metaText}><Ionicons name="time-outline" size={12} /> {fmtDate(a.scheduledAt, { weekday: 'short' })}, {a.timeSlot || fmtTime(a.scheduledAt)}</Text>
        </View>
        <Badge label={a.status === 'Waiting' ? 'Waiting' : STATUS_TEXT[a.status] || a.status} tone={a.status} />
      </View>
      <View style={[c.foot, { marginTop: 10 }]}>
        <View style={c.mode}><Ionicons name={(a.consultationType ? VISIT_ICON[a.consultationType] : 'medkit-outline') as any} size={12} color={colors.accent} /><Text style={c.modeText}>{a.type || 'Visit'}</Text></View>
        <Text style={c.token}>{a.fee ? `${inr(a.fee)} · ${PAY_TEXT[a.paymentStatus || ''] || a.paymentStatus || ''} · ` : ''}Token {a.code}</Text>
      </View>
    </Card>
  );
}

export function RequestCard({ e }: { e: Enquiry }) {
  return (
    <Card onPress={() => router.push(`/request/${e.id}`)} testID="request-card">
      <View style={c.row}>
        <View style={[c.date, { backgroundColor: colors.purpleSoft }]}><Ionicons name="document-text-outline" size={22} color={colors.accent} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={c.name} numberOfLines={1}>{e.requestedProvider ? `Appointment with ${e.requestedProvider}` : e.service || REQUEST_TYPE[e.type] || 'Care request'}</Text>
          <Text style={c.spec} numberOfLines={1}>{[e.visitTypeLabel, e.preferredDateLabel || e.preferredDate?.slice(0, 10), e.preferredTime].filter(Boolean).join(' · ')}</Text>
          <Text style={c.metaText}>{e.code} · {REQUEST_TYPE[e.type] || 'Request'} · {e.createdLabel || fmtDate(e.createdAt)}</Text>
        </View>
        <Badge label={e.status === 'Converted' ? 'Booked' : e.status} tone={e.status} />
      </View>
      {!!e.statusText && <Text style={[c.loc, { marginTop: 8 }]} numberOfLines={2}>{e.statusText}</Text>}
    </Card>
  );
}

const c = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  spec: { fontSize: 13.5, color: colors.textSoft, marginTop: 2 },
  meta: { flexDirection: 'row', gap: 12, marginTop: 4, flexWrap: 'wrap' },
  metaText: { fontSize: 12.5, color: colors.textMuted, marginTop: 3 },
  loc: { fontSize: 13, color: colors.textSoft, marginTop: 10 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, gap: 8 },
  modes: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.purpleSoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  modeText: { fontSize: 11.5, fontWeight: '700', color: colors.accent },
  fee: { fontSize: 14, fontWeight: '800', color: colors.secondary },
  date: { width: 52, height: 56, borderRadius: 14, backgroundColor: colors.pinkSoft, alignItems: 'center', justifyContent: 'center' },
  dateDay: { fontSize: 20, fontWeight: '800', color: colors.secondary },
  dateMon: { fontSize: 11.5, fontWeight: '700', color: colors.secondary, textTransform: 'uppercase' },
  token: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
});
