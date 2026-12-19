import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter, useSegments, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export type ScreenHeaderVariant = 'canvas' | 'surface' | 'transparent';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Jika false, tombol kembali tidak ditampilkan (mis. layar root). */
  showBack?: boolean;
  /** Override handler tombol kembali (mis. kembali ke langkah sebelumnya pada flow multi-step). */
  onBack?: () => void;
  /** Tujuan cadangan saat riwayat navigasi kosong (deep-link / cold start). */
  fallbackHref?: Href;
  /** Latar belakang header (`canvas` default, `surface` untuk halaman detail penuh, `transparent` di atas hero). */
  variant?: ScreenHeaderVariant;
  /** Garis pemisah tipis di bawah header. */
  showDivider?: boolean;
  right?: ReactNode;
}

/**
 * Header layar pendalaman bergaya native mobile (tanpa kotak border berat)
 * dengan fallback route sadar-role ketika dibuka langsung melalui deep link.
 */
export function ScreenHeader({
  title,
  subtitle,
  showBack = true,
  onBack,
  fallbackHref,
  variant = 'canvas',
  showDivider = false,
  right,
}: ScreenHeaderProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const segments = useSegments();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    if (fallbackHref) {
      router.replace(fallbackHref);
      return;
    }
    const group = segments[0];
    if (group === '(mechanic)') {
      router.replace('/(mechanic)/(tabs)');
      return;
    }
    if (group === '(auth)') {
      router.replace('/(auth)/welcome');
      return;
    }
    router.replace('/(client)/(tabs)');
  };

  return (
    <View
      style={[
        styles.header,
        variant === 'surface' && styles.headerSurface,
        variant === 'transparent' && styles.headerTransparent,
        showDivider && styles.headerDivider,
        { paddingTop: insets.top + theme.spacing.sm },
      ]}
    >
      <View style={styles.row}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            hitSlop={4}
            onPress={handleBack}
            style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
          >
            <Ionicons name="arrow-back" size={22} color={theme.colors.textPrimary} />
          </Pressable>
        ) : null}

        <View style={styles.titleBox}>
          <AppText variant="h2" tone="primary" numberOfLines={1}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>

        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  header: {
    backgroundColor: theme.colors.bgCanvas,
    paddingHorizontal: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.md,
  },
  headerSurface: {
    backgroundColor: theme.colors.bgSurface,
  },
  headerTransparent: {
    backgroundColor: theme.colors.transparent,
  },
  headerDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.dividerHairline,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  back: {
    width: theme.touchTarget.min,
    height: theme.touchTarget.min,
    marginLeft: -theme.spacing.sm,
    borderRadius: theme.radii.pill,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  backPressed: {
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
  titleBox: {
    flex: 1,
  },
  subtitle: {
    marginTop: theme.spacing.xxs,
  },
  right: {
    minWidth: theme.touchTarget.min,
    alignItems: 'flex-end' as const,
  },
});
