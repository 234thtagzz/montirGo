import { View } from 'react-native';
import { type TierIconName } from '@/components/ui/custom-icon';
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

interface TierOption {
  key: CalloutFeeTier;
  title: string;
  subtitle: string;
  customIcon: TierIconName;
}

const TIER_OPTIONS: TierOption[] = [
  {
    key: 'motor',
    title: 'Montir Motor',
    subtitle: 'Untuk motor mogok, ban, aki, dll.',
    customIcon: 'tier-motor',
  },
  {
    key: 'mobil',
    title: 'Montir Mobil',
    subtitle: 'Untuk mobil pribadi & niaga ringan',
    customIcon: 'tier-mobil',
  },
  {
    key: 'derek',
    title: 'Derek / Towing',
    subtitle: 'Kendaraan tidak bisa jalan di tempat',
    customIcon: 'tier-derek',
  },
];

export interface TierSelectionListProps {
  calloutTier: CalloutFeeTier;
  pricing: PlatformPricingAndSupport;
  onSelectTier: (tier: CalloutFeeTier) => void;
}

/**
 * Daftar pilihan armada biaya panggil pasti bergaya Grab Selection.
 */
export function TierSelectionList({
  calloutTier,
  pricing,
  onSelectTier,
}: TierSelectionListProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container}>
      <View style={styles.list}>
        {TIER_OPTIONS.map((item, index) => {
          const active = item.key === calloutTier;
          const nextActive = TIER_OPTIONS[index + 1]?.key === calloutTier;
          const isLast = index === TIER_OPTIONS.length - 1;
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
});
