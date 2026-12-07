import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow } from '@/theme';
import { imageUrl, initials } from '@/lib/format';
import { Button } from './Button';

type Icon = keyof typeof Ionicons.glyphMap;

export function Card({ children, style, onPress, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; testID?: string }) {
  if (onPress) {
    return (
      <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { borderColor: colors.secondary, transform: [{ scale: 0.995 }] }]}>
        {children}
      </Pressable>
    );
  }
  return <View testID={testID} style={[s.card, style]}>{children}</View>;
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: Icon }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!active }} onPress={onPress} style={[s.chip, active && s.chipOn]} hitSlop={4}>
      {icon && <Ionicons name={icon} size={15} color={active ? '#fff' : colors.accent} />}
      <Text style={[s.chipText, active && { color: '#fff' }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const TONE: Record<string, [string, string]> = {
  Confirmed: [colors.successSoft, colors.success],
  Completed: [colors.infoSoft, colors.info],
  Waiting: [colors.warningSoft, colors.warning],
  Cancelled: [colors.dangerSoft, colors.danger],
  Closed: [colors.dangerSoft, colors.danger],
  New: [colors.purpleSoft, colors.accent],
  Contacted: [colors.infoSoft, colors.info],
  Converted: [colors.successSoft, colors.success],
  Scheduled: [colors.infoSoft, colors.info],
};
export function Badge({ label, tone }: { label: string; tone?: string }) {
  const [bg, fg] = TONE[tone || label] || [colors.purpleSoft, colors.accent];
  return <View style={[s.badge, { backgroundColor: bg }]}><Text style={[s.badgeText, { color: fg }]}>{label}</Text></View>;
}

export function Avatar({ name, img, size = 52 }: { name?: string; img?: string | null; size?: number }) {
  const uri = imageUrl(img);
  const st = { width: size, height: size, borderRadius: size * 0.3 };
  if (uri) return <Image source={{ uri }} style={[st, { backgroundColor: colors.mint }]} contentFit="cover" transition={150} accessibilityLabel={name} />;
  return (
    <View style={[st, { backgroundColor: colors.purpleSoft, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: colors.accent, fontWeight: '800', fontSize: size * 0.36 }}>{initials(name)}</Text>
    </View>
  );
}

export function IconBox({ name, color = colors.accent, bg = colors.purpleSoft, size = 42 }: { name: Icon; color?: string; bg?: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={name} size={size * 0.5} color={color} /></View>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {action && <Pressable onPress={onAction} hitSlop={8}><Text style={s.sectionAction}>{action}</Text></Pressable>}
    </View>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <View style={s.center}><ActivityIndicator color={colors.secondary} size="large" /><Text style={s.muted}>{label}</Text></View>;
}

export function EmptyState({ icon = 'calendar-outline', title, text, action, onAction }: { icon?: Icon; title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.center}>
      <IconBox name={icon} size={64} color={colors.secondary} bg={colors.pinkSoft} />
      <Text style={s.emptyTitle}>{title}</Text>
      {text && <Text style={s.emptyText}>{text}</Text>}
      {action && <Button title={action} onPress={onAction} small style={{ marginTop: 14 }} />}
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const msg = error instanceof Error ? error.message : String(error || 'Something went wrong');
  const offline = (error as any)?.offline;
  return (
    <View style={s.center}>
      <IconBox name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'} size={64} color={colors.danger} bg={colors.dangerSoft} />
      <Text style={s.emptyTitle}>{offline ? 'Can’t reach Carevaa' : 'Something went wrong'}</Text>
      <Text style={s.emptyText}>{msg}</Text>
      {onRetry && <Button title="Try again" icon="refresh" onPress={onRetry} small style={{ marginTop: 14 }} />}
    </View>
  );
}

export function Notice({ text, tone = 'info', icon }: { text: string; tone?: 'info' | 'success' | 'warning' | 'danger'; icon?: Icon }) {
  const map = { info: [colors.infoSoft, colors.info, 'information-circle'], success: [colors.successSoft, colors.success, 'checkmark-circle'], warning: [colors.warningSoft, colors.warning, 'time'], danger: [colors.dangerSoft, colors.danger, 'alert-circle'] } as const;
  const [bg, fg, ic] = map[tone];
  return (
    <View style={[s.notice, { backgroundColor: bg }]}>
      <Ionicons name={icon || (ic as Icon)} size={18} color={fg} />
      <Text style={[s.noticeText, { color: fg }]}>{text}</Text>
    </View>
  );
}

export function Row({ icon, label, value }: { icon: Icon; label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={s.row}>
      <Ionicons name={icon} size={18} color={colors.accent} style={{ marginTop: 1 }} />
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue}>{String(value)}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16, ...shadow.soft },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 38, borderRadius: radius.pill, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  chipText: { fontSize: 13.5, fontWeight: '600', color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  sectionAction: { fontSize: 14, fontWeight: '700', color: colors.secondary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 6, minHeight: 260 },
  muted: { color: colors.textMuted, marginTop: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 12, textAlign: 'center' },
  emptyText: { fontSize: 14, color: colors.textSoft, textAlign: 'center', lineHeight: 20, maxWidth: 340 },
  notice: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.md, alignItems: 'flex-start' },
  noticeText: { flex: 1, fontSize: 13.5, lineHeight: 19, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { width: 110, fontSize: 13.5, color: colors.textMuted },
  rowValue: { flex: 1, fontSize: 14.5, color: colors.text, fontWeight: '600' },
});
