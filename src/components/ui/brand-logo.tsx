import { Image } from 'expo-image';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export type BrandLogoVariant = 'mark' | 'wordmark' | 'full';
export type BrandLogoSize = 'sm' | 'md' | 'lg' | 'xl';
export type BrandLogoLayout = 'horizontal' | 'vertical';
export type BrandLogoTone = 'auto' | 'light';

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  layout?: BrandLogoLayout;
  /** `'light'` untuk latar belakang biru/gelap; `'auto'` mengikuti Light/Dark Mode. */
  tone?: BrandLogoTone;
  showTagline?: boolean;
  tagline?: string;
  style?: StyleProp<ViewStyle>;
}

const SIZE_METRICS: Record<
  BrandLogoSize,
  { mark: number; fontSize: number; lineHeight: number; taglineSize: number; gap: number }
> = {
  sm: { mark: 28, fontSize: 18, lineHeight: 22, taglineSize: 11, gap: 6 },
  md: { mark: 36, fontSize: 22, lineHeight: 28, taglineSize: 12, gap: 8 },
  lg: { mark: 48, fontSize: 28, lineHeight: 34, taglineSize: 13, gap: 10 },
  xl: { mark: 68, fontSize: 34, lineHeight: 40, taglineSize: 14, gap: 12 },
};

const MARK_BRAND = require('@/assets/images/montirgo-mark.png');
const MARK_LIGHT = require('@/assets/images/splash-icon.png');

/**
 * Logo resmi MontirGo (ikon kunci pas melaju Sky Blue + wordmark `MontirGo`).
 * Mendukung varian `mark`, `wordmark`, dan `full` untuk Light & Dark Mode.
 */
export function BrandLogo({
  variant = 'full',
  size = 'md',
  layout = 'horizontal',
  tone = 'auto',
  showTagline = false,
  tagline = 'Montir terdekat, siap bantu',
  style,
}: BrandLogoProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const metrics = SIZE_METRICS[size];
  const isLightOnBrand = tone === 'light';

  const mainColor = isLightOnBrand
    ? theme.colors.actionPrimaryFg
    : theme.colors.brandWordmarkMain;
  const accentColor = isLightOnBrand
    ? theme.colors.actionPrimaryFg
    : theme.colors.brandWordmarkAccent;
  const taglineColor = isLightOnBrand
    ? theme.colors.textInverseMuted
    : theme.colors.textSecondary;

  const markNode = (
    <Image
      source={isLightOnBrand ? MARK_LIGHT : MARK_BRAND}
      style={{ width: metrics.mark, height: metrics.mark }}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={0}
      accessibilityIgnoresInvertColors
    />
  );

  const wordmarkNode = (
    <View style={layout === 'vertical' ? styles.textCenter : undefined}>
      <Text
        accessibilityRole="text"
        accessibilityLabel="MontirGo"
        style={[
          styles.wordmark,
          {
            fontSize: metrics.fontSize,
            lineHeight: metrics.lineHeight,
            color: mainColor,
          },
        ]}
      >
        Montir
        <Text style={[styles.wordmarkAccent, { color: accentColor }]}>Go</Text>
      </Text>
      {showTagline ? (
        <Text
          style={[
            styles.tagline,
            {
              fontSize: metrics.taglineSize,
              color: taglineColor,
              textAlign: layout === 'vertical' ? 'center' : 'left',
            },
          ]}
        >
          {tagline}
        </Text>
      ) : null}
    </View>
  );

  if (variant === 'mark') {
    return (
      <View accessibilityLabel="MontirGo" style={style}>
        {markNode}
      </View>
    );
  }

  if (variant === 'wordmark') {
    return <View style={style}>{wordmarkNode}</View>;
  }

  return (
    <View
      style={[
        layout === 'vertical' ? styles.vertical : styles.horizontal,
        { gap: metrics.gap },
        style,
      ]}
    >
      {markNode}
      {wordmarkNode}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  horizontal: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  vertical: {
    alignItems: 'center' as const,
  },
  textCenter: {
    alignItems: 'center' as const,
  },
  wordmark: {
    fontFamily: theme.fontFamily.extrabold,
    fontStyle: 'italic' as const,
    letterSpacing: -0.5,
    // Android memotong sisi kanan glif italic bila tidak diberi ruang horizontal.
    paddingHorizontal: 6,
  },
  wordmarkAccent: {
    fontFamily: theme.fontFamily.extrabold,
    fontStyle: 'italic' as const,
  },
  tagline: {
    fontFamily: theme.fontFamily.medium,
    marginTop: theme.spacing.xxs,
    lineHeight: 18,
  },
});
