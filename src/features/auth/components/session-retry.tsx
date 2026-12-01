import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { Ionicons } from '@/components/ui/icon';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

/**
 * Ditampilkan saat sesi belum bisa diverifikasi karena gangguan jaringan.
 */
export function SessionRetryScreen({ onRetry }: { onRetry: () => void }) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <View style={[styles.topBrand, { paddingTop: insets.top + theme.spacing.xl }]}>
        <BrandLogo variant="full" size="md" />
      </View>

      <View style={styles.center}>
        <View style={styles.iconBadge}>
          <Ionicons name="cloud-offline-outline" size={32} color={theme.colors.statusWarningFg} />
        </View>
        <AppText variant="h1" tone="primary" align="center">
          Koneksi terganggu
        </AppText>
        <AppText variant="body" tone="secondary" align="center" style={styles.copy}>
          Tidak dapat memeriksa sesi karena koneksi bermasalah. Periksa internet lalu coba lagi.
        </AppText>
      </View>

      <StickyFooter elevated={false} style={styles.footer}>
        <Button
          label="Coba Lagi"
          icon="refresh-outline"
          shape="pill"
          size="cta"
          fullWidth
          onPress={onRetry}
        />
      </StickyFooter>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.isDark ? theme.colors.bgCanvas : theme.colors.bgSurface,
  },
  topBrand: {
    alignItems: 'center' as const,
  },
  center: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: theme.spacing.xxxl,
    gap: theme.spacing.md,
  },
  iconBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.statusWarningBg,
    borderWidth: 1,
    borderColor: theme.colors.statusWarningBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: theme.spacing.xs,
  },
  copy: {
    maxWidth: 320,
  },
  footer: {
    backgroundColor: theme.isDark ? theme.colors.bgCanvas : theme.colors.bgSurface,
    paddingHorizontal: theme.spacing.xxl,
  },
});
