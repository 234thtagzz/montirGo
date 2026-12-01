import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/ui/icon';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

interface AuthScreenProps {
  title: string;
  subtitle?: string;
  /** Label langkah ringkas di atas judul (mis. "Langkah 1 dari 2"). */
  eyebrow?: string;
  /** Progres 0..1 untuk progress bar tipis Sky Blue di bagian atas (untuk wizard). */
  progress?: number;
  showBack?: boolean;
  /** Override aksi kembali (mis. balik dari Step 2 ke Step 1). */
  onBack?: () => void;
  /** Fallback bila tidak ada riwayat navigasi (default `/(auth)/welcome`). */
  backFallback?: Href;
  /** Elemen kanan sejajar tombol kembali (mis. pill peran). */
  topRight?: ReactNode;
  /** CTA tetap di thumb-zone bawah (sadar keyboard & safe-area). */
  footer?: ReactNode;
  footerSummary?: ReactNode;
  children: ReactNode;
}

/**
 * Kerangka layar auth 100% native mobile (full-bleed datar, tanpa kartu form web).
 * Mengikuti prinsip 8pt grid, judul besar bersih, dan CTA pill di thumb zone.
 */
export function AuthScreen({
  title,
  subtitle,
  eyebrow,
  progress,
  showBack = true,
  onBack,
  backFallback = '/(auth)/welcome',
  topRight,
  footer,
  footerSummary,
  children,
}: AuthScreenProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(backFallback);
  };

  const clampedProgress =
    typeof progress === 'number' ? Math.max(0, Math.min(1, progress)) : null;

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + theme.spacing.sm }]}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            hitSlop={6}
            onPress={handleBack}
            style={({ pressed }) => [styles.backBtn, pressed && styles.backPressed]}
          >
            <Ionicons name="arrow-back" size={22} color={theme.colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.backPlaceholder} />
        )}

        {topRight ? <View style={styles.topRight}>{topRight}</View> : null}
      </View>

      {clampedProgress !== null ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.round(clampedProgress * 100),
          }}
          style={styles.progressTrack}
        >
          <View style={[styles.progressFill, { width: `${Math.round(clampedProgress * 100)}%` }]} />
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: footer ? theme.spacing.xxl : insets.bottom + theme.spacing.xxl },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heading}>
            {eyebrow ? (
              <AppText variant="overline" tone="brand">
                {eyebrow}
              </AppText>
            ) : null}
            <AppText variant="h1" tone="primary" style={styles.title}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="body" tone="secondary" style={styles.subtitle}>
                {subtitle}
              </AppText>
            ) : null}
          </View>

          <View style={styles.body}>{children}</View>
        </ScrollView>

        {footer ? (
          <StickyFooter summary={footerSummary} elevated={false} style={styles.stickyFooter}>
            {footer}
          </StickyFooter>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.isDark ? theme.colors.bgCanvas : theme.colors.bgSurface,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: theme.spacing.sm,
    minHeight: 56,
  },
  backBtn: {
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
  backPlaceholder: {
    width: theme.touchTarget.min,
    height: theme.touchTarget.min,
  },
  topRight: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  progressTrack: {
    height: 4,
    marginHorizontal: theme.spacing.xxl,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    overflow: 'hidden' as const,
    marginBottom: theme.spacing.xs,
  },
  progressFill: {
    height: '100%' as const,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.actionPrimaryBg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.xxl,
    paddingTop: theme.spacing.lg,
  },
  heading: {
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xxl,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
  },
  subtitle: {
    marginTop: theme.spacing.xxs,
  },
  body: {
    gap: theme.spacing.lg,
  },
  stickyFooter: {
    backgroundColor: theme.isDark ? theme.colors.bgCanvas : theme.colors.bgSurface,
    paddingHorizontal: theme.spacing.xxl,
  },
});
