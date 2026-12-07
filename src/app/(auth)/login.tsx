import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Notice } from '@/components/ui';
import { useAuth } from '@/auth/AuthContext';
import { cleanMobile, isEmail } from '@/lib/validate';
import { colors, font } from '@/theme';

export default function Login() {
  const { login, sessionNote, clearNote } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    const id = identifier.trim();
    if (!id || !password) return setError('Please enter your email/phone and password.');
    if (id.includes('@') ? !isEmail(id) : !cleanMobile(id)) return setError('Enter a valid email address or a 10-digit mobile number.');
    setBusy(true);
    try {
      clearNote();
      await login(id.includes('@') ? id : cleanMobile(id), password);
      // the navigator switches to the app automatically once signed in
    } catch (e: any) {
      setError(e?.message || 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={['bottom']}>
      <Text style={font.h1}>Welcome to Carevaa</Text>
      <Text style={[font.small, { marginTop: 6, marginBottom: 22 }]}>Sign in with the email or mobile number of your Carevaa patient account.</Text>
      {!!sessionNote && <View style={{ marginBottom: 14 }}><Notice tone="warning" text={sessionNote} /></View>}
      <Input label="Email or mobile number" icon="person-outline" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="username" textContentType="username" placeholder="you@example.com or 98XXXXXXXX" returnKeyType="next" testID="login-id" />
      <Input label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} password autoComplete="password" textContentType="password" placeholder="Your password" returnKeyType="go" onSubmitEditing={submit} testID="login-password" />
      <Pressable onPress={() => router.push('/forgot-password')} style={{ alignSelf: 'flex-end', marginBottom: 18 }} hitSlop={8}>
        <Text style={s.link}>Forgot password?</Text>
      </Pressable>
      {!!error && <View style={{ marginBottom: 14 }}><Notice tone="danger" text={error} /></View>}
      <Button title="Sign in" onPress={submit} loading={busy} testID="login-submit" />
      <View style={s.foot}>
        <Text style={font.small}>New to Carevaa? </Text>
        <Pressable onPress={() => router.replace('/register')} hitSlop={8}><Text style={s.link}>Create an account</Text></Pressable>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  link: { color: colors.secondary, fontWeight: '700', fontSize: 14 },
  foot: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 22, flexWrap: 'wrap' },
});
