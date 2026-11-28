import { Image, type ImageSource } from 'expo-image';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useThemedStyles, type AppTheme } from '@/theme';

export type ServiceIconName = 'ban' | 'aki' | 'montir' | 'derek' | 'bensin' | 'servis';
export type TierIconName = 'tier-motor' | 'tier-mobil' | 'tier-derek';
export type MapIconName = 'marker-mechanic-motor' | 'marker-mechanic-car' | 'marker-client-pin';
export type FeatureIconName = 'ai-assistant' | 'pay-qris' | 'pay-cash';

export type CustomIconName = ServiceIconName | TierIconName | MapIconName | FeatureIconName;

export type CustomIconBadge = 'none' | 'squircle' | 'circle';
export type CustomIconBadgeTone = 'brand' | 'subtle' | 'surface';

export interface CustomIconProps {
  name: CustomIconName;
  /** Ukuran ikon di dalam wadah (default `40`). */
  size?: number;
  /** Bungkus ikon dengan wadah tonal lembut ala Grab/Gojek. */
  badge?: CustomIconBadge;
  badgeTone?: CustomIconBadgeTone;
  /** Ukuran wadah badge saat `badge !== 'none'` (default `Math.round(size * 1.45)`). */
  badgeSize?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export const CUSTOM_ICON_SOURCES: Record<CustomIconName, ImageSource> = {
  ban: require('@/assets/icons/services/ban.png'),
  aki: require('@/assets/icons/services/aki.png'),
  montir: require('@/assets/icons/services/montir.png'),
  derek: require('@/assets/icons/services/derek.png'),
  bensin: require('@/assets/icons/services/bensin.png'),
  servis: require('@/assets/icons/services/servis.png'),
  'tier-motor': require('@/assets/icons/tiers/tier-motor.png'),
  'tier-mobil': require('@/assets/icons/tiers/tier-mobil.png'),
  'tier-derek': require('@/assets/icons/tiers/tier-derek.png'),
  'marker-mechanic-motor': require('@/assets/icons/map/marker-mechanic-motor.png'),
  'marker-mechanic-car': require('@/assets/icons/map/marker-mechanic-car.png'),
  'marker-client-pin': require('@/assets/icons/map/marker-client-pin.png'),
  'ai-assistant': require('@/assets/icons/features/ai-assistant.png'),
  'pay-qris': require('@/assets/icons/features/pay-qris.png'),
  'pay-cash': require('@/assets/icons/features/pay-cash.png'),
};

/**
 * Komponen terpusat untuk seluruh custom icon Soft 2.5D MontirGo (Opsi A).
 * Memakai `expo-image` agar tajam di layar kepadatan tinggi serta mulus di Light & Dark Mode.
 */
export function CustomIcon({
  name,
  size = 40,
  badge = 'none',
  badgeTone = 'brand',
  badgeSize,
  accessibilityLabel,
  style,
}: CustomIconProps) {
  const styles = useThemedStyles(createStyles);

  const imageNode = (
    <Image
      source={CUSTOM_ICON_SOURCES[name]}
      style={{ width: size, height: size }}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={0}
      accessibilityLabel={badge === 'none' ? accessibilityLabel : undefined}
      accessibilityIgnoresInvertColors
    />
  );

  if (badge === 'none') {
    return style ? <View style={style}>{imageNode}</View> : imageNode;
  }

  const resolvedBadgeSize = badgeSize ?? Math.round(size * 1.45);
  const radius = badge === 'circle' ? resolvedBadgeSize / 2 : Math.round(resolvedBadgeSize * 0.28);

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.badgeBase,
        badgeTone === 'brand' && styles.badgeBrand,
        badgeTone === 'subtle' && styles.badgeSubtle,
        badgeTone === 'surface' && styles.badgeSurface,
        {
          width: resolvedBadgeSize,
          height: resolvedBadgeSize,
          borderRadius: radius,
        },
        style,
      ]}
    >
      {imageNode}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  badgeBase: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderCurve: theme.components.card.borderCurve,
  },
  badgeBrand: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
  },
  badgeSubtle: {
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
  badgeSurface: {
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
});
