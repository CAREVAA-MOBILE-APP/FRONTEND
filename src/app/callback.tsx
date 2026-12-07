import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, type Enquiry } from '@/api';
import { useAuth } from '@/auth/AuthContext';
import { useApi } from '@/hooks/useApi';
import { usePincode } from '@/hooks/usePincode';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { Button } from '@/components/Button';
import { Card, Chip, Notice } from '@/components/ui';
import { cleanMobile, isEmail, isName, isPincode, MSG } from '@/lib/validate';
import { colors, font } from '@/theme';

// "Request a callback" – the same form as the website (POST /enquiries, type "callback");
// a care advisor calls back and the request shows under Bookings → Requests on the app and the website.
const TIME_SLOTS = ['Morning (8am – 12pm)', 'Afternoon (12pm – 4pm)', 'Evening (4pm – 8pm)', 'Anytime'];

export default function Callback() {
  const params = useLocalSearchParams<{ service?: string }>();
  const { user } = useAuth();
  const services = useApi(() => api.services());
  const [f, setF] = useState({
    name: user?.name || '', phone: String(user?.phone || '').replace(/\D/g, '').slice(-10), email: user?.email || '',
    pincode: user?.pincode || '', city: user?.city || '', district: user?.district || '', state: user?.state || '', locality: user?.locality || '',
    service: params.service || '', preferredTime: TIME_SLOTS[3], message: '', consent: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ message: string; enquiry: Enquiry } | null>(null);
  const patch = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setErrors((e) => { const n = { ...e }; Object.keys(p).forEach((k) => delete n[k]); return n; }); };
  const pin = usePincode(f, patch);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Please enter your name'; else if (!isName(f.name)) e.name = MSG.name;
    if (!cleanMobile(f.phone)) e.phone = MSG.phone;
    if (f.email && !isEmail(f.email)) e.email = MSG.email;
    if (!f.service) e.service = 'Choose a service';
    if (f.pincode && !isPincode(f.pincode)) e.pincode = MSG.pincode;
    if (!f.consent) e.consent = 'Please allow us to contact you';
    setErrors(e); setServerError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const res = await api.book({
        type: 'callback', name: f.name.trim(), phone: cleanMobile(f.phone), email: f.email.trim() || undefined,
        pincode: f.pincode || undefined, city: f.city.trim() || undefined, district: f.district || undefined, state: f.state || undefined, locality: f.locality || undefined,
        service: f.service, preferredTime: f.preferredTime, message: f.message.trim() || undefined, consent: true, source: 'mobile-app',
      });
      setDone(res);
    } catch (err: any) { setServerError(err?.message || 'Could not send the request'); } finally { setBusy(false); }
  };

  if (done) {
    return (
      <Screen footer={<View style={{ gap: 10 }}><Button title="Track my request" onPress={() => router.replace({ pathname: '/bookings', params: { tab: 'requests' } })} testID="cb-track" /><Button title="Back" variant="outline" onPress={() => router.back()} /></View>}>
        <View style={{ alignItems: 'center', marginTop: 20 }}>
          <View style={s.tick}><Ionicons name="checkmark" size={42} color="#fff" /></View>
          <Text style={[font.h1, { marginTop: 14 }]}>Request received!</Text>
          <Text style={[font.small, { textAlign: 'center', marginTop: 6 }]}>{done.message}</Text>
        </View>
        <Card style={{ marginTop: 20, alignItems: 'center' }}>
          <Text style={s.label}>YOUR REQUEST ID</Text>
          <Text style={s.code} testID="cb-code" selectable>{done.enquiry.code}</Text>
        </Card>
      </Screen>
    );
  }
  return (
    <Screen footer={<Button title="Request a callback" icon="call-outline" onPress={submit} loading={busy} testID="cb-submit" />}>
      <Text style={[font.small, { marginBottom: 16 }]}>Share a few details and our care advisor will call you back to plan the right care.</Text>
      {!!serverError && <View style={{ marginBottom: 14 }}><Notice tone="danger" text={serverError} /></View>}
      <Input label="Full name" required value={f.name} onChangeText={(v) => patch({ name: v })} error={errors.name} autoComplete="name" testID="cb-name" />
      <Input label="Mobile number" required prefix="+91" value={f.phone} onChangeText={(v) => patch({ phone: v.replace(/\D/g, '').slice(0, 10) })} error={errors.phone} keyboardType="phone-pad" testID="cb-phone" />
      <Input label="Email (optional)" value={f.email} onChangeText={(v) => patch({ email: v })} error={errors.email} keyboardType="email-address" autoCapitalize="none" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Input label="PIN code" value={f.pincode} onChangeText={(v) => patch({ pincode: v.replace(/\D/g, '').slice(0, 6) })} error={errors.pincode} keyboardType="number-pad" hint={pin.checking ? 'Checking…' : f.state ? [f.district, f.state].filter(Boolean).join(', ') : undefined} /></View>
        <View style={{ flex: 1 }}><Input label="City" value={f.city} onChangeText={(v) => patch({ city: v })} /></View>
      </View>
      {pin.localities.length > 0 && <Select label="Area / locality" value={f.locality} options={pin.localities} onChange={(v) => patch({ locality: v })} searchable />}
      <Select label="Service needed" required value={f.service} options={(services.data?.services || []).map((x) => x.name)} onChange={(v) => patch({ service: v })} error={errors.service} placeholder="Choose a service" testID="cb-service" />
      <Text style={s.fl}>Best time to call</Text>
      <View style={s.chips}>{TIME_SLOTS.map((t) => <Chip key={t} label={t} active={f.preferredTime === t} onPress={() => patch({ preferredTime: t })} />)}</View>
      <Input label="Anything we should know? (optional)" value={f.message} onChangeText={(v) => patch({ message: v.slice(0, 1000) })} multiline />
      <Pressable onPress={() => patch({ consent: !f.consent })} style={s.consent} accessibilityRole="checkbox" accessibilityState={{ checked: f.consent }}>
        <Ionicons name={f.consent ? 'checkbox' : 'square-outline'} size={22} color={f.consent ? colors.secondary : colors.textMuted} />
        <Text style={[font.small, { flex: 1 }]}>I agree to be contacted by Carevaa about this request.</Text>
      </Pressable>
      {!!errors.consent && <Text style={{ color: colors.danger, fontSize: 12.5 }}>{errors.consent}</Text>}
    </Screen>
  );
}

const s = StyleSheet.create({
  fl: { fontSize: 13.5, fontWeight: '600', color: colors.text, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  consent: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 4 },
  tick: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11.5, fontWeight: '800', letterSpacing: 1.4, color: colors.textMuted },
  code: { fontSize: 28, fontWeight: '800', color: colors.secondary, marginTop: 6 },
});
