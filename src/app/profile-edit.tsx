import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth/AuthContext';
import { usePincode } from '@/hooks/usePincode';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { Button } from '@/components/Button';
import { Chip, Notice } from '@/components/ui';
import { cleanMobile, isEmail, isName, isPincode, MSG } from '@/lib/validate';
import { CARE_FOR, CARE_NEEDS, GENDERS } from '@/lib/patient';
import { colors } from '@/theme';

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const list = (v?: string[]) => (v || []).join(', ');

// PUT /auth/me – the same profile the website's patient dashboard edits
export default function ProfileEdit() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({
    name: user?.name || '', email: user?.email || '', phone: String(user?.phone || '').replace(/\D/g, '').slice(-10), age: user?.age != null ? String(user.age) : '', gender: user?.gender || '',
    bloodGroup: user?.bloodGroup || '', ecName: user?.emergencyContact?.name || '', ecRelation: user?.emergencyContact?.relation || '', ecPhone: String(user?.emergencyContact?.phone || '').replace(/\D/g, '').slice(-10), careFor: user?.careFor || 'Myself', patientName: user?.patientName || '', careNeed: user?.careNeed || '',
    pincode: user?.pincode || '', city: user?.city || '', district: user?.district || '', state: user?.state || '', locality: user?.locality || '',
    allergies: list(user?.allergies), conditions: list(user?.conditions),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const patch = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setErrors((e) => { const n = { ...e }; Object.keys(p).forEach((k) => delete n[k]); return n; }); };
  const pin = usePincode(f, patch);

  const save = async () => {
    const e: Record<string, string> = {};
    if (!isName(f.name)) e.name = MSG.name;
    if (f.email && !isEmail(f.email)) e.email = MSG.email;
    if (f.phone && !cleanMobile(f.phone)) e.phone = MSG.phone;
    if (f.age && (!/^\d{1,3}$/.test(f.age) || Number(f.age) > 120)) e.age = 'Enter the age in years';
    if (f.pincode && !isPincode(f.pincode)) e.pincode = MSG.pincode;
    if (f.careFor !== 'Myself' && f.patientName && !isName(f.patientName)) e.patientName = MSG.name;
    if (f.ecPhone && !cleanMobile(f.ecPhone)) e.ecPhone = 'Enter a valid 10-digit number for the emergency contact';
    if (f.ecName && !isName(f.ecName)) e.ecName = MSG.name;
    setErrors(e); setMsg(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const { user: u } = await api.updateMe({
        name: f.name.trim(), email: f.email.trim() || undefined, phone: f.phone ? cleanMobile(f.phone) : undefined, age: f.age ? Number(f.age) : undefined, gender: f.gender || undefined,
        bloodGroup: f.bloodGroup || undefined, emergencyContact: { name: f.ecName.trim(), relation: f.ecRelation.trim(), phone: f.ecPhone ? cleanMobile(f.ecPhone) : '' }, careFor: f.careFor, patientName: f.careFor === 'Myself' ? '' : f.patientName.trim(), careNeed: f.careNeed || undefined,
        pincode: f.pincode || undefined, city: f.city.trim() || undefined, district: f.district, state: f.state, locality: f.locality,
        allergies: f.allergies.split(',').map((x) => x.trim()).filter(Boolean), conditions: f.conditions.split(',').map((x) => x.trim()).filter(Boolean),
      });
      setUser(u);
      setMsg({ tone: 'success', text: 'Your profile has been saved.' });
      setTimeout(() => router.back(), 700);
    } catch (err: any) { setMsg({ tone: 'danger', text: err.message }); } finally { setBusy(false); }
  };

  return (
    <Screen footer={<Button title="Save profile" icon="checkmark" onPress={save} loading={busy} testID="profile-save" />}>
      {msg && <View style={{ marginBottom: 14 }}><Notice tone={msg.tone} text={msg.text} /></View>}
      <Text style={s.h}>Account</Text>
      <Input label="Full name" required value={f.name} onChangeText={(v) => patch({ name: v })} error={errors.name} autoComplete="name" testID="pe-name" />
      <Input label="Email" value={f.email} onChangeText={(v) => patch({ email: v })} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Input label="Mobile number" prefix="+91" value={f.phone} onChangeText={(v) => patch({ phone: v.replace(/\D/g, '').slice(0, 10) })} error={errors.phone} keyboardType="phone-pad" autoComplete="tel" />

      <Text style={s.h}>Patient</Text>
      <Text style={s.label}>Who needs care?</Text>
      <View style={s.chips}>{CARE_FOR.map((c) => <Chip key={c} label={c === 'Other' ? 'Someone else' : c} active={f.careFor === c} onPress={() => patch({ careFor: c })} />)}</View>
      {f.careFor !== 'Myself' && <Input label="Patient's name" value={f.patientName} onChangeText={(v) => patch({ patientName: v })} error={errors.patientName} />}
      <Select label="Care needed" value={f.careNeed} options={CARE_NEEDS.map((n) => n.value)} onChange={(v) => patch({ careNeed: v })} />
      <View style={s.two}>
        <View style={{ flex: 1 }}><Input label="Age" value={f.age} onChangeText={(v) => patch({ age: v.replace(/\D/g, '').slice(0, 3) })} error={errors.age} keyboardType="number-pad" testID="pe-age" /></View>
        <View style={{ flex: 1 }}><Select label="Gender" value={f.gender} options={GENDERS} onChange={(v) => patch({ gender: v })} /></View>
      </View>
      <Select label="Blood group" value={f.bloodGroup} options={BLOOD} onChange={(v) => patch({ bloodGroup: v })} />
      <Input label="Allergies" value={f.allergies} onChangeText={(v) => patch({ allergies: v })} placeholder="Comma separated, e.g. Penicillin, Dust" />
      <Input label="Health conditions" value={f.conditions} onChangeText={(v) => patch({ conditions: v })} placeholder="Comma separated, e.g. Diabetes, BP" />

      <Text style={s.h}>Emergency contact</Text>
      <View style={s.two}>
        <View style={{ flex: 1 }}><Input label="Name" value={f.ecName} onChangeText={(v) => patch({ ecName: v })} error={errors.ecName} autoComplete="name" /></View>
        <View style={{ flex: 1 }}><Input label="Relation" value={f.ecRelation} onChangeText={(v) => patch({ ecRelation: v })} placeholder="e.g. Son" /></View>
      </View>
      <Input label="Mobile number" prefix="+91" value={f.ecPhone} onChangeText={(v) => patch({ ecPhone: v.replace(/\D/g, '').slice(0, 10) })} error={errors.ecPhone} keyboardType="phone-pad" testID="pe-ec-phone" />

      <Text style={s.h}>Address</Text>
      <View style={s.two}>
        <View style={{ flex: 1 }}><Input label="PIN code" value={f.pincode} onChangeText={(v) => patch({ pincode: v.replace(/\D/g, '').slice(0, 6) })} error={errors.pincode} keyboardType="number-pad" hint={pin.checking ? 'Checking…' : f.state ? [f.district, f.state].filter(Boolean).join(', ') : undefined} /></View>
        <View style={{ flex: 1 }}><Input label="City" value={f.city} onChangeText={(v) => patch({ city: v })} /></View>
      </View>
      {pin.localities.length > 0 && <Select label="Area / locality" value={f.locality} options={pin.localities} onChange={(v) => patch({ locality: v })} searchable />}
    </Screen>
  );
}

const s = StyleSheet.create({
  h: { fontSize: 13, fontWeight: '800', color: colors.secondary, letterSpacing: 1, textTransform: 'uppercase', marginTop: 8, marginBottom: 10 },
  label: { fontSize: 13.5, fontWeight: '600', color: colors.text, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  two: { flexDirection: 'row', gap: 12 },
});
