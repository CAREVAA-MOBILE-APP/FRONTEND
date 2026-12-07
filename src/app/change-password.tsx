import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth/AuthContext';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Notice } from '@/components/ui';
import { font } from '@/theme';

export default function ChangePassword() {
  const { setUser } = useAuth();
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setMsg(null);
    if (!cur) return setMsg({ tone: 'danger', text: 'Enter your current password.' });
    if (pw.length < 6) return setMsg({ tone: 'danger', text: 'New password must be at least 6 characters.' });
    if (pw !== pw2) return setMsg({ tone: 'danger', text: 'New passwords do not match.' });
    setBusy(true);
    try {
      const { user } = await api.updateMe({ currentPassword: cur, password: pw });
      setUser(user);
      setMsg({ tone: 'success', text: 'Your password has been changed.' });
      setTimeout(() => router.back(), 800);
    } catch (e: any) { setMsg({ tone: 'danger', text: e.message }); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <Text style={[font.small, { marginBottom: 18 }]}>Your new password works on the app and on carevaa.com.</Text>
      {msg && <View style={{ marginBottom: 14 }}><Notice tone={msg.tone} text={msg.text} /></View>}
      <Input label="Current password" password value={cur} onChangeText={setCur} autoComplete="current-password" textContentType="password" />
      <Input label="New password" password value={pw} onChangeText={setPw} hint="At least 6 characters" autoComplete="new-password" textContentType="newPassword" />
      <Input label="Confirm new password" password value={pw2} onChangeText={setPw2} autoComplete="new-password" textContentType="newPassword" />
      <Button title="Change password" onPress={save} loading={busy} />
    </Screen>
  );
}
