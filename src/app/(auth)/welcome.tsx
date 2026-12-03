import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const WELCOME_HERO = require('@/assets/images/welcome-hero.png');
const WAVE_HEIGHT = 44;
const WAVE_OVERLAP = 28;

/**
 * Layar Welcome MontirGo (Opsi 1A + 2A — Full-Bleed Welcoming Mechanic + Grab-Style S-Wave).
 * - Atas: Kanvas solid Sky Blue lembut (`#E0F2FE` Light / `#0C2A44` Dark) + BrandLogo + ilustrasi flat edge-to-edge
 * - Tengah: Pemisah gelombang S-wave organik (`react-native-svg`) menumpuk di atas tepi jalan ilustrasi
 * - Bawah: Panel putih/gelap bersih dengan 2 tombol pill di thumb zone
 */
export default function WelcomeScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();

  const bottomPadding = Math.max(insets.bottom, theme.spacing.lg) + theme.spacing.md;
  const heroHeight = Math.round(windowWidth * (9 / 16));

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
          <Image
            source={WELCOME_HERO}
            style={{ width: windowWidth, height: heroHeight, maxHeight: 300 }}
            contentFit="contain"
            contentPosition="bottom"
            cachePolicy="memory-disk"
            transition={0}
            accessibilityLabel="Ilustrasi ramah montir MontirGo melambaikan tangan di samping skuter dan mobil"
          />
        </View>
      </View>

      <View style={styles.bottomSection}>
        <Svg
          width="100%"
          height={WAVE_HEIGHT}
          viewBox="0 0 375 44"
          preserveAspectRatio="none"
          style={styles.wave}
          pointerEvents="none"
        >
          <Path
            d="M0 20 C110 38 250 4 375 18 L375 44 L0 44 Z"
            fill={theme.colors.welcomeSheetBg}
          />
        </Svg>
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
    justifyContent: 'space-between' as const,
  },
  brandArea: {
    alignItems: 'center' as const,
    paddingHorizontal: theme.spacing.xxl,
  },
  tagline: {
    marginTop: theme.spacing.sm,
    lineHeight: 22,
  },
  illustrationWrap: {
    width: '100%' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
  },
  bottomSection: {
    marginTop: -WAVE_OVERLAP,
  },
  wave: {
    marginBottom: -1,
  },
  bottomSheet: {
    backgroundColor: theme.colors.welcomeSheetBg,
    paddingHorizontal: theme.spacing.xxl,
    paddingTop: theme.spacing.lg,
    gap: theme.spacing.md,
  },
});
