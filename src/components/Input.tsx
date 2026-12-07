import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/theme';
import { useFormNav, type InputHandle } from './Screen';

type Props = TextInputProps & { label?: string; error?: string | null; hint?: string; icon?: keyof typeof Ionicons.glyphMap; password?: boolean; required?: boolean; prefix?: string };

export const Input = forwardRef<InputHandle, Props>(function Input({ label, error, hint, icon, password, required, prefix, style, multiline, ...rest }, outerRef) {
  const [hidden, setHidden] = useState(true);
  const [focus, setFocus] = useState(false);
  const ref = useRef<InputHandle>(null);
  useImperativeHandle(outerRef, () => ref.current as InputHandle);
  const nav = useFormNav();
  useEffect(() => (nav && rest.editable !== false ? nav.register(ref) : undefined), [nav, rest.editable]);

  // Single-line fields get a "Next" key that moves to the field below and keeps the keyboard open.
  // Fields with their own submit action (e.g. password → Sign in) keep it.
  const ownSubmit = !!rest.onSubmitEditing;
  const chain = !multiline && !ownSubmit && !!nav;
  const returnKeyType = rest.returnKeyType ?? (chain ? 'next' : undefined);
  // remember whether the person was typing when they touched the eye, then keep the cursor in the field:
  // Android re-creates the keyboard when the password mode changes, so the focus is put straight back
  const hasFocus = useRef(false);
  const blurredAt = useRef(0);
  const toggle = () => {
    setHidden((h) => !h);
    // touching the eye can take the focus a moment before the press is handled
    if (hasFocus.current || Date.now() - blurredAt.current < 800) setTimeout(() => ref.current?.focus(), 0);
  };
  return (
    <View style={s.wrap}>
      {label && <Text style={s.label}>{label}{required && <Text style={{ color: colors.secondary }}> *</Text>}</Text>}
      <View style={[s.box, multiline && { alignItems: 'flex-start', paddingVertical: 10 }, focus && s.focus, !!error && s.err]}>
        {icon && <Ionicons name={icon} size={18} color={focus ? colors.accent : colors.textMuted} style={multiline ? { marginTop: 2 } : undefined} />}
        {prefix && <Text style={s.prefix}>{prefix}</Text>}
        <TextInput
          {...rest}
          ref={ref}
          returnKeyType={returnKeyType}
          submitBehavior={multiline ? undefined : chain && returnKeyType === 'next' ? 'submit' : rest.submitBehavior}
          onSubmitEditing={chain && returnKeyType === 'next' ? () => { nav!.focusNext(ref); } : rest.onSubmitEditing}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={password && hidden}
          autoCapitalize={password ? 'none' : rest.autoCapitalize}
          autoCorrect={password ? false : rest.autoCorrect}
          multiline={multiline}
          onFocus={(e) => { hasFocus.current = true; setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { hasFocus.current = false; blurredAt.current = Date.now(); setFocus(false); rest.onBlur?.(e); }}
          style={[s.input, multiline && { minHeight: 80, textAlignVertical: 'top' }, style]}
          accessibilityLabel={rest.accessibilityLabel ?? label}
        />
        {password && (
          <Pressable onPress={toggle} focusable={false} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'} testID={rest.testID ? `${rest.testID}-eye` : undefined}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
});

const s = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: 13.5, fontWeight: '600', color: colors.text, marginBottom: 6 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', borderRadius: radius.md, paddingHorizontal: 14 },
  focus: { borderColor: colors.accent },
  err: { borderColor: colors.danger },
  input: { flex: 1, minWidth: 0, fontSize: 15.5, color: colors.text, paddingVertical: 12 },
  prefix: { fontSize: 15.5, color: colors.textSoft, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 12.5, marginTop: 5 },
  hint: { color: colors.textMuted, fontSize: 12.5, marginTop: 5 },
});
