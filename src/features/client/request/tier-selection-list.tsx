import { Pressable, View } from 'react-native';
import { CustomIcon, type TierIconName } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { AppText } from '@/components/ui/text';
import {
  getCalloutFeeAmountForTier,
  type CalloutFeeTier,
  type PlatformPricingAndSupport,
} from '@/features/client/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

export interface TierOption {
  key: CalloutFeeTier;
  title: string;
  shortSubtitle: string;
  subtitle: string;
  customIcon: TierIconName;
}

export const TIER_OPTIONS: TierOption[] = [
  {
    key: 'motor',
    title: 'Montir Motor',
    shortSubtitle: 'Motor mogok, ban, aki',
    subtitle: 'Untuk motor mogok, ban, aki, dll.',
    customIcon: 'tier-motor',
  },
  {
    key: 'mobil',
    title: 'Montir Mobil',
    shortSubtitle: 'Mobil pribadi & niaga',
    subtitle: 'Untuk mobil pribadi & niaga ringan',
    customIcon: 'tier-mobil',
  },
  {
    key: 'derek',
    title: 'Derek / Towing',
    shortSubtitle: 'Tidak bisa jalan',
    subtitle: 'Kendaraan tidak bisa jalan di tempat',
    customIcon: 'tier-derek',
  },
];

export function getTierOption(tier: CalloutFeeTier): TierOption {
  return TIER_OPTIONS.find((item) => item.key === tier) ?? TIER_OPTIONS[0];
}

export interface TierSelectionListProps {
  calloutTier: CalloutFeeTier;
  allowedTiers: CalloutFeeTier[];
  pricing: PlatformPricingAndSupport;
  onSelectTier: (tier: CalloutFeeTier) => void;
}

/**
 * Pilihan armada biaya panggil pasti yang otomatis menyesuaikan jenis kendaraan.
 * - Motor / Mobil: 2 kartu sejajar (Montir sesuai jenis vs Derek / Towing).
 * - Lainnya / belum ditentukan: 3 baris lengkap.
 */
export function TierSelectionList({
  calloutTier,
  allowedTiers,
  pricing,
  onSelectTier,
}: TierSelectionListProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const visibleOptions = TIER_OPTIONS.filter((item) =>
    allowedTiers.includes(item.key),
  );
  const useTwoColumnCards = visibleOptions.length === 2;

  return (
    <View style={styles.container}>
      {useTwoColumnCards ? (
        <View style={styles.cardRow}>
          {visibleOptions.map((item) => {
            const active = item.key === calloutTier;
            const tariff = getCalloutFeeAmountForTier(pricing, item.key);
            const formatted = formatIDR(tariff);

            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${item.title}, ${item.subtitle}, biaya panggil ${formatted}`}
                onPress={() => onSelectTier(item.key)}
                style={({ pressed }) => [
                  styles.tierCard,
                  active && styles.tierCardActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.tierCardTop}>
                  <CustomIcon name={item.customIcon} size={34} />
                  {active ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={theme.colors.actionPrimaryBg}
                    />
                  ) : (
                    <Ionicons
                      name="ellipse-outline"
                      size={20}
                      color={theme.colors.borderDefault}
                    />
                  )}
                </View>

                <AppText
                  variant="bodyStrong"
                  tone={active ? 'brand' : 'primary'}
                  numberOfLines={1}
                >
                  {item.title}
                </AppText>
                <AppText variant="caption" tone="secondary" numberOfLines={1}>
                  {item.shortSubtitle}
                </AppText>
                <AppText
                  variant="title"
                  tone={active ? 'brand' : 'primary'}
                  tabular
                  style={styles.tierCardPrice}
                >
                  {formatted}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.list}>
          {visibleOptions.map((item, index) => {
            const active = item.key === calloutTier;
            const nextActive = visibleOptions[index + 1]?.key === calloutTier;
            const isLast = index === visibleOptions.length - 1;
            const tariff = getCalloutFeeAmountForTier(pricing, item.key);
            const formatted = formatIDR(tariff);

            return (
              <ListRow
                key={item.key}
                title={item.title}
                subtitle={item.subtitle}
                customIcon={item.customIcon}
                customIconSize={40}
                value={formatted}
                valueTabular
                selected={active}
                showChevron={false}
                showDivider={!isLast && !active && !nextActive}
                accessibilityLabel={`${item.title}, ${item.subtitle}, biaya panggil ${formatted}`}
                onPress={() => onSelectTier(item.key)}
                style={[styles.row, !active && styles.rowIdle]}
              />
            );
          })}
        </View>
      )}

      <View style={styles.transparencyRow}>
        <Ionicons
          name="shield-checkmark-outline"
          size={15}
          color={theme.colors.textBrand}
        />
        <AppText variant="caption" tone="secondary" style={styles.transparencyCopy}>
          Biaya panggil pasti. Biaya perbaikan/suku cadang wajib kamu setujui dulu di lokasi.
        </AppText>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: {
    gap: theme.spacing.sm,
  },
  cardRow: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  tierCard: {
    flex: 1,
    minHeight: 124,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderCurve: theme.components.card.borderCurve,
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1.5,
    borderColor: theme.colors.borderDefault,
    gap: theme.spacing.xxs,
  },
  tierCardActive: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.actionPrimaryBg,
  },
  tierCardTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: theme.spacing.xs,
  },
  tierCardPrice: {
    marginTop: theme.spacing.xs,
  },
  list: {
    gap: theme.spacing.xxs,
  },
  row: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  rowIdle: {
    borderWidth: 1.5,
    borderColor: theme.colors.transparent,
  },
  transparencyRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
  },
  transparencyCopy: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
