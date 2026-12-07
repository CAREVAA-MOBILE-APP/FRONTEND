import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, RefreshControl, StyleSheet, View, useWindowDimensions, type StyleProp, type TextInput, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { colors } from '@/theme';

export type InputHandle = React.ComponentRef<typeof TextInput>;

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: React.ReactNode; // pinned to the bottom; rides on top of the keyboard when it is open
  contentStyle?: StyleProp<ViewStyle>;
  bg?: string;
};

// ---- "Next" key support: inputs on a screen register here so the keyboard's Next key moves to the field below
type FieldRef = React.RefObject<InputHandle | null>;
type FormNav = { register: (r: FieldRef) => () => void; focusNext: (r: FieldRef) => Promise<boolean> };
const FormNavCtx = createContext<FormNav | null>(null);
export const useFormNav = () => useContext(FormNavCtx);

function useFormNavValue(): FormNav {
  const fields = useRef(new Set<FieldRef>());
  const register = useCallback((r: FieldRef) => { fields.current.add(r); return () => { fields.current.delete(r); }; }, []);
  const focusNext = useCallback(async (current: FieldRef) => {
    // order fields by where they are on screen (top to bottom, then left to right)
    const pos = await Promise.all([...fields.current].map((r) => new Promise<{ r: FieldRef; x: number; y: number } | null>((res) => {
      const el = r.current as any;
      if (!el?.measureInWindow || (el.props && el.props.editable === false)) return res(null);
      el.measureInWindow((x: number, y: number, w: number, h: number) => res(w || h ? { r, x, y } : null));
    })));
    const list = pos.filter(Boolean).sort((a, b) => (Math.abs(a!.y - b!.y) > 8 ? a!.y - b!.y : a!.x - b!.x)) as { r: FieldRef }[];
    const i = list.findIndex((p) => p.r === current);
    const next = i >= 0 ? list[i + 1] : undefined;
    if (next?.r.current) { next.r.current.focus(); return true; }
    Keyboard.dismiss();
    return false;
  }, []);
  return useMemo(() => ({ register, focusNext }), [register, focusNext]);
}

// Safe-area aware page with keyboard handling. Content is capped at 720 pt wide so tablets/iPads stay readable.
// The focused field is always scrolled above the keyboard (and above the pinned footer button).
export function Screen({ children, scroll = true, edges = ['bottom'], refreshing, onRefresh, footer, contentStyle, bg = colors.cream }: Props) {
  const nav = useFormNavValue();
  const insets = useSafeAreaInsets();
  const [footerH, setFooterH] = useState(0);
  const bottomInset = edges.includes('bottom') ? insets.bottom : 0;
  // In landscape on a phone the keyboard takes most of the screen: the action button then stays at the
  // bottom (under the keyboard) so the field being typed in keeps the space. In portrait it rides on the keyboard.
  const { height } = useWindowDimensions();
  const sticky = height >= 480;
  const body = scroll ? (
    <KeyboardAwareScrollView
      bottomOffset={(footer && sticky ? footerH : 0) + 24}
      keyboardShouldPersistTaps="handled"
      // dragging no longer closes the keyboard on Android (it closed it while people were moving between fields)
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
      contentContainerStyle={[st.content, contentStyle]}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.secondary} colors={[colors.secondary]} /> : undefined}
      showsVerticalScrollIndicator={false}
    >
      <View style={st.inner}>{children}</View>
    </KeyboardAwareScrollView>
  ) : <View style={[st.fill, st.inner, contentStyle]}>{children}</View>;
  return (
    <FormNavCtx.Provider value={nav}>
      <SafeAreaView edges={edges} style={[st.fill, { backgroundColor: bg }]}>
        <View style={st.fill}>{body}</View>
        {footer && (
          <KeyboardStickyView enabled={sticky} offset={{ closed: 0, opened: bottomInset }}>
            <View style={st.footer} onLayout={(e) => setFooterH(Math.round(e.nativeEvent.layout.height))}>
              <View style={st.inner}>{footer}</View>
            </View>
          </KeyboardStickyView>
        )}
      </SafeAreaView>
    </FormNavCtx.Provider>
  );
}

const st = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border },
});
