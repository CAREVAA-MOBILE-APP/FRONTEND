import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { Button } from '@/components/Button';
import { Chip, Notice } from '@/components/ui';
import { api } from '@/api';
import { useAuth } from '@/auth/AuthContext';
import { usePincode } from '@/hooks/usePincode';
import { cleanMobile, isEmail, isName, isPincode, MSG } from '@/lib/validate';
import { colors, font } from '@/theme';
import { CARE_FOR, CARE_NEEDS, GENDERS } from '@/lib/patient';



export default function Register() {
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [acc, setAcc] = useState({ name: '', identifier: '', password: '', confirm: '' });
  const [d, setD] = useState({ careFor: 'Myself', patientName: '', careNeed: '', careNeedDetail: '', age: '', gender: '', phone: '', pincode: '', city: '', district: '', state: '', locality: '', conditions: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const patch = (p: Partial<typeof d>) => { setD((x) => ({ ...x, ...p })); setErrors((e) => { const n = { ...e }; Object.keys(p).forEach((k) => delete n[k]); return n; }); };
  const pin = usePincode(d, patch);
  const forSelf = d.careFor === 'Myself';
  const need = CARE_NEEDS.find((n) => n.value === d.careNeed);

  const [checking, setChecking] = useState(false);
  const next = async () => {
    const e: Record<string, string> = {};
    const id = acc.identifier.trim();
    if (!isName(acc.name)) e.name = MSG.name;
    if (!id) e.identifier = 'Enter your email or mobile number';
    else if (id.includes('@') ? !isEmail(id) : !cleanMobile(id)) e.identifier = 'Enter a valid email address or a 10-digit mobile number';
    if (acc.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (acc.confirm !== acc.password) e.confirm = 'Passwords do not match';
    setErrors(e);
    if (Object.keys(e).length) return;
    // same check as the website: stop here if the email / mobile is already registered
    setError(''); setChecking(true);
    try {
      await api.registerCheck(acc.name.trim(), id.includes('@') ? id.toLowerCase() : cleanMobile(id), acc.password);
    } catch (err: any) {
      setChecking(false);
      if (err?.status === 409) setErrors({ identifier: err.message }); else setError(err?.message || 'Please try again.');
      return;
    }
    setChecking(false);
    if (!id.includes('@') && !d.phone) patch({ phone: cleanMobile(id) });
    setStep(2);
  };

  const submit = async () => {
    const e: Record<string, string> = {};
    const age = Number(d.age);
    if (!forSelf && !isName(d.patientName)) e.patientName = "Enter the patient's name (letters only)";
    if (!d.careNeed) e.careNeed = 'Choose the care you need';
    if (d.age === '' || !Number.isInteger(age) || age < 0 || age > 120) e.age = 'Enter the age in years';
    if (!d.gender) e.gender = 'Select the gender';
    if (!cleanMobile(d.phone)) e.phone = MSG.phone;
    if (!isPincode(d.pincode)) e.pincode = MSG.pincode;
    else if (pin.found === false) e.pincode = 'We could not find this PIN code. Please check it.';
    if (!d.city.trim()) e.city = 'Enter your city';
    setErrors(e);
    setError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const id = acc.identifier.trim();
      await register({
        name: acc.name.trim(), identifier: id.includes('@') ? id.toLowerCase() : cleanMobile(id), password: acc.password, confirmPassword: acc.confirm,
        careFor: d.careFor, patientName: forSelf ? '' : d.patientName.trim(), careNeed: d.careNeed, careNeedDetail: d.careNeedDetail.trim(),
        age: d.age, gender: d.gender, phone: cleanMobile(d.phone), city: d.city.trim(), pincode: d.pincode.trim(), district: d.district, state: d.state, locality: d.locality, conditions: d.conditions,
      });
    } catch (err: any) {
      setError(err?.message || 'Could not create the account. Please try again.');
      if (err?.status === 409) setStep(1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={step === 1
      ? <Button title="Continue" iconRight="arrow-forward" onPress={next} loading={checking} testID="reg-next" />
      : <View style={{ flexDirection: 'row', gap: 10 }}><Button title="Back" variant="outline" onPress={() => setStep(1)} style={{ flex: 1 }} /><Button title="Create account" onPress={submit} loading={busy} style={{ flex: 2 }} testID="reg-submit" /></View>}>
      <Text style={s.step}>Step {step} of 2</Text>
      <Text style={font.h1}>{step === 1 ? 'Create your account' : 'About the patient'}</Text>
      <Text style={[font.small, { marginTop: 6, marginBottom: 20 }]}>{step === 1 ? 'You can use this account on the app and on carevaa.com.' : 'This helps our care team prepare for the first visit.'}</Text>
      {!!error && <View style={{ marginBottom: 14 }}><Notice tone="danger" text={error} /></View>}

      {step === 1 ? (
        <>
          <Input label="Full name" required icon="person-outline" value={acc.name} onChangeText={(v) => setAcc({ ...acc, name: v })} error={errors.name} autoComplete="name" textContentType="name" placeholder="Your full name" testID="reg-name" />
          <Input label="Email or mobile number" required icon="at-outline" value={acc.identifier} onChangeText={(v) => setAcc({ ...acc, identifier: v })} error={errors.identifier} autoCapitalize="none" keyboardType="email-address" autoComplete="username" placeholder="you@example.com or 98XXXXXXXX" testID="reg-id" />
          <Input label="Create password" required icon="lock-closed-outline" password value={acc.password} onChangeText={(v) => setAcc({ ...acc, password: v })} error={errors.password} hint="At least 6 characters" autoComplete="new-password" textContentType="newPassword" testID="reg-password" />
          <Input label="Confirm password" required icon="lock-closed-outline" password value={acc.confirm} onChangeText={(v) => setAcc({ ...acc, confirm: v })} error={errors.confirm} autoComplete="new-password" textContentType="newPassword" testID="reg-confirm" />
          <View style={s.foot}>
            <Text style={font.small}>Already have an account? </Text>
            <Pressable onPress={() => router.replace('/login')} hitSlop={8}><Text style={s.link}>Sign in</Text></Pressable>
          </View>
        </>
      ) : (
        <>
          <Text style={s.label}>Who needs care? <Text style={{ color: colors.secondary }}>*</Text></Text>
          <View style={s.chips}>{CARE_FOR.map((c) => <Chip key={c} label={c === 'Other' ? 'Someone else' : c} active={d.careFor === c} onPress={() => patch({ careFor: c })} />)}</View>
          {!forSelf && <Input label="Patient's name" required value={d.patientName} onChangeText={(v) => patch({ patientName: v })} error={errors.patientName} placeholder={`Name of your ${d.careFor === 'Other' ? 'family member' : d.careFor.toLowerCase()}`} />}
          <Select label="What care do you need?" required value={d.careNeed} options={CARE_NEEDS.map((n) => n.value)} onChange={(v) => patch({ careNeed: v, careNeedDetail: '' })} error={errors.careNeed} testID="reg-need" />
          {need?.ask && (need.options
            ? <><Text style={s.label}>{need.ask}</Text><View style={s.chips}>{need.options.map((o) => <Chip key={o} label={o} active={d.careNeedDetail === o} onPress={() => patch({ careNeedDetail: d.careNeedDetail === o ? '' : o })} />)}</View></>
            : <Input label={need.ask} value={d.careNeedDetail} onChangeText={(v) => patch({ careNeedDetail: v.slice(0, 200) })} placeholder={need.placeholder} />)}
          <View style={s.two}>
            <View style={{ flex: 1 }}><Input label={forSelf ? 'Your age' : "Patient's age"} required value={d.age} onChangeText={(v) => patch({ age: v.replace(/\D/g, '').slice(0, 3) })} keyboardType="number-pad" error={errors.age} placeholder="Years" testID="reg-age" /></View>
            <View style={{ flex: 1 }}><Select label="Gender" required value={d.gender} options={GENDERS} onChange={(v) => patch({ gender: v })} error={errors.gender} testID="reg-gender" /></View>
          </View>
          <Input label="Mobile number" required prefix="+91" value={d.phone} onChangeText={(v) => patch({ phone: v.replace(/\D/g, '').slice(0, 10) })} keyboardType="phone-pad" error={errors.phone} autoComplete="tel" placeholder="10-digit number" testID="reg-phone" />
          <View style={s.two}>
            <View style={{ flex: 1 }}><Input label="PIN code" required value={d.pincode} onChangeText={(v) => patch({ pincode: v.replace(/\D/g, '').slice(0, 6) })} keyboardType="number-pad" error={errors.pincode} hint={pin.checking ? 'Checking…' : d.state ? `${d.district ? d.district + ', ' : ''}${d.state}` : undefined} autoComplete="postal-code" testID="reg-pincode" /></View>
            <View style={{ flex: 1 }}><Input label="City" required value={d.city} onChangeText={(v) => patch({ city: v })} error={errors.city} testID="reg-city" /></View>
          </View>
          {pin.localities.length > 0 && <Select label="Area / locality" value={d.locality} options={pin.localities} onChange={(v) => patch({ locality: v })} searchable />}
          <Input label="Health conditions (optional)" value={d.conditions} onChangeText={(v) => patch({ conditions: v })} placeholder="e.g. Diabetes, BP" />
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  step: { color: colors.secondary, fontWeight: '800', fontSize: 12.5, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  label: { fontSize: 13.5, fontWeight: '600', color: colors.text, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  two: { flexDirection: 'row', gap: 12 },
  link: { color: colors.secondary, fontWeight: '700', fontSize: 14 },
  foot: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10, flexWrap: 'wrap' },
});
