import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export interface StickyFooterProps {
  children: ReactNode;
  /** Slot ringkas di atas CTA (mis. ringkasan harga pasti atau metode bayar). */
  summary?: ReactNode;
  /** Matikan bayangan atas saat menempel di dalam sheet yang sudah punya elevasi. */
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Wadah aksi bawah tetap (thumb-zone) dengan safe-area inset dan garis pemisah halus.
 * Otomatis mengurangi padding bawah saat keyboard terbuka agar CTA rapat di atas keyboard.
 */
export function StickyFooter({
  children,
  summary,
  elevated = true,
  style,
}: StickyFooterProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const bottomPadding = keyboardVisible
    ? theme.spacing.sm
    : Math.max(insets.bottom, theme.spacing.md) + theme.spacing.sm;

  return (
    <View
      style={[
        styles.container,
        elevated && theme.elevation.sheet,
        { paddingBottom: bottomPadding },
        style,
      ]}
    >
      {summary ? <View style={styles.summary}>{summary}</View> : null}
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: {
    backgroundColor: theme.colors.bgSurface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.dividerHairline,
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.md,
  },
  summary: {
    marginBottom: theme.spacing.sm,
  },
  actions: {
    gap: theme.spacing.sm,
  },
});
