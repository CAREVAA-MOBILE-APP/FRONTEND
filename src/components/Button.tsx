import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/theme';

type Variant = 'primary' | 'dark' | 'outline' | 'ghost' | 'danger' | 'soft';
type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const V: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.secondary, fg: '#fff' },
  dark: { bg: colors.primary, fg: '#fff' },
  outline: { bg: '#fff', fg: colors.primary, border: colors.borderStrong },
  ghost: { bg: 'transparent', fg: colors.accent },
  danger: { bg: colors.dangerSoft, fg: colors.danger, border: '#F5C6CC' },
  soft: { bg: colors.purpleSoft, fg: colors.accent },
};

export function Button({ title, onPress, variant = 'primary', icon, iconRight, loading, disabled, small, style, testID }: Props) {
  const v = V[variant];
  const off = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        s.base,
        small && s.small,
        { backgroundColor: v.bg, borderColor: v.border ?? v.bg, opacity: off ? 0.55 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { paddingHorizontal: 6 },
        style,
      ]}
      hitSlop={6}
    >
      {loading ? <ActivityIndicator color={v.fg} size="small" /> : (
        <View style={s.row}>
          {icon && <Ionicons name={icon} size={small ? 16 : 18} color={v.fg} />}
          <Text style={[s.text, small && s.smallText, { color: v.fg }]} numberOfLines={1}>{title}</Text>
          {iconRight && <Ionicons name={iconRight} size={small ? 16 : 18} color={v.fg} />}
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: { minHeight: 50, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  small: { minHeight: 38, borderRadius: radius.sm, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontSize: 15.5, fontWeight: '700' },
  smallText: { fontSize: 13.5 },
});
