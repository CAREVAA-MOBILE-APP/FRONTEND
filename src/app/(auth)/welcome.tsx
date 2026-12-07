import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Notice } from '@/components/ui';
import { useAuth } from '@/auth/AuthContext';
import { colors, gradients } from '@/theme';

const POINTS: [keyof typeof Ionicons.glyphMap, string, string][] = [
  ['medkit-outline', 'Verified professionals', 'Doctors, nurses, physiotherapists and care takers checked by Carevaa'],
  ['calendar-outline', 'Book in a minute', 'Home visit, clinic visit or online consultation – pick a free slot'],
  ['notifications-outline', 'Never miss a visit', 'Token number, status updates and reminders on your phone'],
];

export default function Welcome() {
  const { sessionNote } = useAuth();
  return (
    <LinearGradient colors={gradients.deep} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.wrap}>
          <View style={s.inner}>
            <View style={s.logoBox}><Image source={require('../../../assets/logo.png')} style={s.logo} contentFit="contain" accessibilityLabel="Carevaa" /></View>
            <Text style={s.kicker}>CAREVAA HEALTHCARE</Text>
            <Text style={s.title}>Trusted care,{'\n'}at home and beyond</Text>
            <Text style={s.sub}>Book doctors and home healthcare with the same account you use on carevaa.com.</Text>
            <View style={{ gap: 12, marginTop: 26 }}>
              {POINTS.map(([icon, t, d]) => (
                <View key={t} style={s.point}>
                  <View style={s.pointIcon}><Ionicons name={icon} size={20} color="#fff" /></View>
                  <View style={{ flex: 1 }}><Text style={s.pointT}>{t}</Text><Text style={s.pointD}>{d}</Text></View>
                </View>
              ))}
            </View>
          </View>
          <View style={[s.inner, { gap: 12, marginTop: 30 }]}>
            {!!sessionNote && <Notice tone="warning" text={sessionNote} />}
            <Button title="Sign in" onPress={() => router.push('/login')} testID="go-login" />
            <Button title="Create a patient account" variant="outline" onPress={() => router.push('/register')} testID="go-register" />
            <Text style={s.note}>Doctors and partners: please use your dashboard on www.carevaa.com.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'space-between', padding: 22, paddingTop: 28 },
  inner: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  logoBox: { width: 72, height: 72, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 58, height: 58 },
  kicker: { color: colors.onDeep, fontSize: 12, letterSpacing: 2, fontWeight: '700', marginTop: 22 },
  title: { color: '#fff', fontSize: 32, fontWeight: '800', lineHeight: 38, marginTop: 8 },
  sub: { color: 'rgba(255,255,255,0.75)', fontSize: 15.5, lineHeight: 22, marginTop: 10 },
  point: { flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  pointIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' },
  pointT: { color: '#fff', fontWeight: '700', fontSize: 15 },
  pointD: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 2, lineHeight: 18 },
  note: { color: 'rgba(255,255,255,0.6)', fontSize: 12.5, textAlign: 'center', marginTop: 4 },
});
