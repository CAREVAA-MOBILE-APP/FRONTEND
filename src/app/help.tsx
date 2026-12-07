import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, type Contact } from '@/api';
import { useApi } from '@/hooks/useApi';
import { Screen } from '@/components/Screen';
import { Card, ErrorView, IconBox, Loading } from '@/components/ui';
import { WEBSITE } from '@/lib/config';
import { colors } from '@/theme';

// contact details are the ones the admin saves for the website (Admin → Website content → Contact)
export default function Help() {
  const { data, error, loading, reload } = useApi(() => api.content<Contact>('contact'));
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView error={error} onRetry={reload} />;
  const c = data?.items?.[0] || {};
  const digits = (v?: string) => String(v || '').replace(/[^\d+]/g, '');
  const wa = digits(c.whatsapp || c.phone).replace(/^\+/, '');
  // social pages saved in Admin → Website content → Contact (shown as @handle)
  const handle = (url?: string) => (url ? `@${String(url).replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop()}` : undefined);
  const open = (url?: string) => () => { if (url) Linking.openURL(/^https?:/.test(url) ? url : `https://${url}`); };
  const items: [keyof typeof Ionicons.glyphMap, string, string | undefined, () => void][] = [
    ['call-outline', 'Call us', c.phone, () => Linking.openURL(`tel:${digits(c.phone)}`)],
    ['logo-whatsapp', 'WhatsApp', c.whatsapp || c.phone, () => Linking.openURL(`https://wa.me/${wa.length === 10 ? `91${wa}` : wa}`)],
    ['mail-outline', 'Email', c.email, () => Linking.openURL(`mailto:${c.email}`)],
    ['logo-instagram', 'Instagram', handle(c.instagram), open(c.instagram)],
    ['logo-facebook', 'Facebook', handle(c.facebook), open(c.facebook)],
    ['logo-youtube', 'YouTube', handle(c.youtube), open(c.youtube)],
    ['logo-linkedin', 'LinkedIn', handle(c.linkedin), open(c.linkedin)],
    ['globe-outline', 'Website', 'www.carevaa.com', () => Linking.openURL(WEBSITE)],
  ];
  return (
    <Screen>
      <Text style={s.intro}>Our care team helps with bookings, changes and anything about your visit.</Text>
      <View style={{ gap: 10 }}>
        {items.filter(([, , v]) => v).map(([icon, label, value, onPress]) => (
          <Card key={label} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name={icon} />
            <View style={{ flex: 1 }}><Text style={s.label}>{label}</Text><Text style={s.value}>{value}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Card>
        ))}
      </View>
      {!!(c.hours || c.address) && (
        <Card style={{ marginTop: 14 }}>
          {!!c.hours && <Text style={s.value}><Ionicons name="time-outline" size={14} /> {c.hours}</Text>}
          {!!c.address && <Text style={[s.value, { marginTop: 8 }]}><Ionicons name="location-outline" size={14} /> {c.address}</Text>}
        </Card>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  intro: { fontSize: 14.5, color: colors.textSoft, marginBottom: 16, lineHeight: 21 },
  label: { fontSize: 13, color: colors.textMuted },
  value: { fontSize: 15, color: colors.text, fontWeight: '700', marginTop: 2 },
});
