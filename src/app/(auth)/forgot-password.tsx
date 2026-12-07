import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Notice } from '@/components/ui';
import { api } from '@/api';
import { useAuth } from '@/auth/AuthContext';
import { cleanMobile, MSG } from '@/lib/validate';
import { colors, font } from '@/theme';

// Same flow as the website: mobile number -> SMS code -> new password (POST /auth/forgot-password, /verify-otp, /reset-password)
export default function ForgotPassword() {
  const { adoptSession } = useAuth();
  const [step, setStep] = useState<'phone' | 'code' | 'password'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const run = async (fn: () => Promise<void>) => {
    setError(''); setBusy(true);
    try { await fn(); } catch (e: any) { setError(e?.message || 'Something went wrong. Please try again.'); } finally { setBusy(false); }
  };

  const sendCode = () => run(async () => {
    const m = cleanMobile(phone);
    if (!m) throw new Error(MSG.phone);
    const r = await api.forgotPassword(m);
    setInfo(r.message || 'We have sent a 6-digit code to your mobile number.');
    setWait(r.resendIn || 60);
    setStep('code');
  });
  const verify = () => run(async () => {
    if (!/^\d{4,8}$/.test(code.trim())) throw new Error('Enter the code from the SMS');
    const r = await api.verifyOtp(cleanMobile(phone), code.trim());
    setResetToken(r.resetToken);
    setInfo('');
    setStep('password');
  });
  const save = () => run(async () => {
    if (pw.length < 6) throw new Error('Password must be at least 6 characters');
    if (pw !== pw2) throw new Error('Passwords do not match');
    const r = await api.resetPassword(resetToken, pw);
    if (r.token && r.user && r.user.role === 'patient') await adoptSession(r.token, r.user); // signed in straight away
    else router.replace('/login');
  });

  return (
    <Screen>
      <Text style={font.h1}>Reset your password</Text>
      <Text style={[font.small, { marginTop: 6, marginBottom: 20 }]}>
        {step === 'phone' ? 'Enter the mobile number of your Carevaa account. We will send you a verification code by SMS.' : step === 'code' ? `Enter the code sent to +91 ${cleanMobile(phone)}.` : 'Choose a new password for your account.'}
      </Text>
      {!!info && <View style={{ marginBottom: 14 }}><Notice tone="success" text={info} /></View>}
      {!!error && <View style={{ marginBottom: 14 }}><Notice tone="danger" text={error} /></View>}

      {step === 'phone' && (
        <>
          <Input label="Mobile number" prefix="+91" value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))} keyboardType="phone-pad" autoComplete="tel" placeholder="10-digit number" testID="fp-phone" />
          <Button title="Send code" onPress={sendCode} loading={busy} testID="fp-send" />
          <Text style={[font.tiny, { marginTop: 14, textAlign: 'center' }]}>Signed up with email only? Please contact Carevaa support from the Help page on carevaa.com.</Text>
        </>
      )}
      {step === 'code' && (
        <>
          <Input label="Verification code" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" placeholder="6-digit code" testID="fp-code" />
          <Button title="Verify code" onPress={verify} loading={busy} />
          <Pressable disabled={wait > 0 || busy} onPress={sendCode} style={{ alignSelf: 'center', marginTop: 16 }} hitSlop={8}>
            <Text style={{ color: wait > 0 ? colors.textMuted : colors.secondary, fontWeight: '700' }}>{wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}</Text>
          </Pressable>
          <Pressable onPress={() => { setStep('phone'); setCode(''); setInfo(''); }} style={{ alignSelf: 'center', marginTop: 12 }} hitSlop={8}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>Change mobile number</Text>
          </Pressable>
        </>
      )}
      {step === 'password' && (
        <>
          <Input label="New password" password value={pw} onChangeText={setPw} hint="At least 6 characters" autoComplete="new-password" textContentType="newPassword" />
          <Input label="Confirm new password" password value={pw2} onChangeText={setPw2} autoComplete="new-password" textContentType="newPassword" />
          <Button title="Save new password" onPress={save} loading={busy} />
        </>
      )}
    </Screen>
  );
}
