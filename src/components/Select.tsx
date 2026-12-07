import React, { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/theme';

export type Option = { label: string; value: string; hint?: string };
type Props = {
  label?: string;
  value?: string;
  options: (Option | string)[];
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string | null;
  required?: boolean;
  searchable?: boolean;
  icon?: keyof typeof import('@expo/vector-icons').Ionicons.glyphMap;
  testID?: string;
};

// A dropdown that opens as a bottom sheet – large touch targets and a search box for long lists.
export function Select({ label, value, options, onChange, placeholder = 'Select', error, required, searchable, icon, testID }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const insets = useSafeAreaInsets();
  const opts = useMemo(() => options.map((o) => (typeof o === 'string' ? { label: o, value: o } : o)), [options]);
  const shown = useMemo(() => (q ? opts.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : opts), [opts, q]);
  const current = opts.find((o) => o.value === value);
  const close = () => { setOpen(false); setQ(''); };
  return (
    <View style={{ marginBottom: 14 }}>
      {label && <Text style={s.label}>{label}{required && <Text style={{ color: colors.secondary }}> *</Text>}</Text>}
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={[s.box, !!error && { borderColor: colors.danger }]}>
        {icon && <Ionicons name={icon} size={18} color={colors.textMuted} />}
        <Text style={[s.value, !current && { color: colors.textMuted }]} numberOfLines={1}>{current?.label || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      {!!error && <Text style={s.error}>{error}</Text>}
      <Modal visible={open} transparent animationType="slide" onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
        <Pressable style={s.backdrop} onPress={close} accessibilityLabel="Close" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.sheetWrap} pointerEvents="box-none">
          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <View style={s.grip} />
            <View style={s.head}>
              <Text style={s.title}>{label || placeholder}</Text>
              <Pressable onPress={close} hitSlop={10}><Ionicons name="close" size={24} color={colors.textSoft} /></Pressable>
            </View>
            {(searchable || opts.length > 8) && (
              <View style={s.search}>
                <Ionicons name="search" size={18} color={colors.textMuted} />
                <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={colors.textMuted} style={s.searchInput} autoCorrect={false} />
              </View>
            )}
            <FlatList
              data={shown}
              keyExtractor={(o) => o.value}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 420 }}
              ListEmptyComponent={<Text style={s.empty}>Nothing matches “{q}”</Text>}
              renderItem={({ item }) => {
                const on = item.value === value;
                return (
                  <Pressable onPress={() => { onChange(item.value); close(); }} style={({ pressed }) => [s.opt, on && s.optOn, pressed && { backgroundColor: colors.tint }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.optText, on && { color: colors.secondary, fontWeight: '700' }]}>{item.label}</Text>
                      {item.hint && <Text style={s.optHint}>{item.hint}</Text>}
                    </View>
                    {on && <Ionicons name="checkmark-circle" size={20} color={colors.secondary} />}
                  </Pressable>
                );
              }}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13.5, fontWeight: '600', color: colors.text, marginBottom: 6 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', borderRadius: radius.md, paddingHorizontal: 14 },
  value: { flex: 1, fontSize: 15.5, color: colors.text },
  error: { color: colors.danger, fontSize: 12.5, marginTop: 5 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,10,35,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 8, width: '100%', maxWidth: 640, alignSelf: 'center' },
  grip: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, marginBottom: 8, minHeight: 44 },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 8 },
  opt: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 12, borderRadius: radius.sm },
  optOn: { backgroundColor: colors.pinkSoft },
  optText: { fontSize: 15.5, color: colors.text },
  optHint: { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 24 },
});
