import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { Ionicons } from '@/components/ui/icon';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { signOut } from '@/features/auth/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

/**
 * Akun dengan role database 'admin' tidak boleh memakai aplikasi mobile.
 */
export default function AdminOnlyScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showToast } = useToast();

  const handleLogout = async () => {
    try {
      await signOut();
      router.replace('/(auth)/welcome');
    } catch {
      showToast({
        tone: 'danger',
        title: 'Gagal keluar',
        message: 'Tidak dapat keluar. Coba lagi.',
      });
    }
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topBrand, { paddingTop: insets.top + theme.spacing.xl }]}>
        <BrandLogo variant="full" size="md" />
      </View>

      <View style={styles.center}>
        <View style={styles.iconBadge}>
          <Ionicons name="desktop-outline" size={32} color={theme.colors.textBrand} />
        </View>
        <AppText variant="h1" tone="primary" align="center">
          Khusus panel admin web
        </AppText>
        <AppText variant="body" tone="secondary" align="center" style={styles.copy}>
          Aplikasi mobile MontirGo hanya untuk akun Pelanggan dan Mitra Montir. Silakan keluar untuk masuk dengan akun lain, atau buka panel admin di browser.
        </AppText>
      </View>

      <StickyFooter elevated={false} style={styles.footer}>
        <Button
          label="Keluar dari Akun"
          icon="log-out-outline"
          variant="danger"
          shape="pill"
          size="cta"
          fullWidth
          onPress={() => void handleLogout()}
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
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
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
