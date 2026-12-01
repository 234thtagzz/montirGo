import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const WELCOME_HERO = require('@/assets/images/welcome-hero.png');

/**
 * Layar Welcome MontirGo (Opsi 1B + 2A — Grab-Style Solid Split + Flat Design Minimalism).
 * - 100% bebas gradient (permukaan solid bersih di Light & Dark Mode)
 * - Atas: Kanvas solid Sky Blue lembut (Light) / Deep Navy-Sky (Dark) + BrandLogo + ilustrasi flat transparan
 * - Bawah: Panel lengkung bersih (`borderRadius: 32`) dengan 2 tombol pill di thumb zone (tanpa Google palsu)
 */
export default function WelcomeScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const bottomPadding = Math.max(insets.bottom, theme.spacing.lg) + theme.spacing.md;

  return (
    <View style={styles.screen}>
      <View style={[styles.heroStage, { paddingTop: insets.top + theme.spacing.xxl }]}>
        <View style={styles.brandArea}>
          <BrandLogo variant="full" layout="vertical" size="lg" />
          <AppText variant="bodyMedium" tone="secondary" align="center" style={styles.tagline}>
            {'Cari montir terpercaya,\nkapan saja, di mana saja.'}
          </AppText>
        </View>

        <View style={styles.illustrationWrap}>
          <View style={styles.haloCircle} />
          <Image
            source={WELCOME_HERO}
            style={styles.illustration}
            contentFit="contain"
            cachePolicy="memory-disk"
            transition={0}
            accessibilityLabel="Ilustrasi flat minimalist montir dan skuter servis MontirGo"
          />
        </View>
      </View>

      <View style={[styles.bottomSheet, { paddingBottom: bottomPadding }]}>
        <Button
          label="Masuk"
          trailingIcon="arrow-forward"
          variant="primary"
          shape="pill"
          size="cta"
          fullWidth
          onPress={() => router.push('/(auth)/login')}
        />
        <Button
          label="Daftar Akun"
          variant="outlineBrand"
          shape="pill"
          size="cta"
          fullWidth
          onPress={() => router.push('/(auth)/choose-role')}
        />
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.welcomeHeroBg,
  },
  heroStage: {
    flex: 1,
    backgroundColor: theme.colors.welcomeHeroBg,
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: theme.spacing.xxxl,
    justifyContent: 'space-between' as const,
  },
  brandArea: {
    alignItems: 'center' as const,
  },
  tagline: {
    marginTop: theme.spacing.sm,
    lineHeight: 22,
  },
  illustrationWrap: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: theme.spacing.md,
  },
  haloCircle: {
    position: 'absolute' as const,
    width: 248,
    height: 248,
    borderRadius: 124,
    backgroundColor: theme.colors.welcomeHaloBg,
  },
  illustration: {
    width: '100%' as const,
    maxWidth: 320,
    height: '100%' as const,
    maxHeight: 268,
  },
  bottomSheet: {
    marginTop: -theme.spacing.xl,
    backgroundColor: theme.colors.welcomeSheetBg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderCurve: theme.components.sheet.borderCurve,
    paddingHorizontal: theme.spacing.xxl,
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.md,
  },
});
