import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { AppText } from '@/components/ui/text';
import type { ClientVehicle } from '@/features/client/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export interface BookingOptionStripProps {
  selectedVehicle: ClientVehicle | null;
  hasDetailError: boolean;
  hasDetailContent: boolean;
  hasSignalWarning: boolean;
  onPressVehicle: () => void;
  onPressDetail: () => void;
  onPressLocationHelp: () => void;
}

/**
 * Strip aksi cepat 3 kolom bergaya bar opsi Grab (Kendaraan | Detail | Sinyal Lemah).
 */
export function BookingOptionStrip({
  selectedVehicle,
  hasDetailError,
  hasDetailContent,
  hasSignalWarning,
  onPressVehicle,
  onPressDetail,
  onPressLocationHelp,
}: BookingOptionStripProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const vehicleLabel = selectedVehicle
    ? `${selectedVehicle.brand} ${selectedVehicle.model}`
    : 'Kendaraan';
  const vehicleIcon =
    selectedVehicle?.type === 'motor' ? 'bicycle-outline' : 'car-sport-outline';

  return (
    <View style={styles.wrap}>
      <HairlineDivider />
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pilih kendaraan: ${vehicleLabel}`}
          onPress={onPressVehicle}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <Ionicons
            name={vehicleIcon}
            size={17}
            color={selectedVehicle ? theme.colors.textBrand : theme.colors.textSecondary}
          />
          <AppText
            variant="label"
            tone={selectedVehicle ? 'brand' : 'primary'}
            numberOfLines={1}
            style={styles.label}
          >
            {vehicleLabel}
          </AppText>
          {selectedVehicle ? <View style={[styles.dot, styles.dotBrand]} /> : null}
        </Pressable>

        <View style={styles.vDivider} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buka detail keluhan dan nomor WhatsApp"
          onPress={onPressDetail}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <Ionicons
            name="document-text-outline"
            size={17}
            color={
              hasDetailError
                ? theme.colors.statusDangerFg
                : hasDetailContent
                  ? theme.colors.textBrand
                  : theme.colors.textSecondary
            }
          />
          <AppText
            variant="label"
            tone={hasDetailError ? 'danger' : 'primary'}
            numberOfLines={1}
            style={styles.label}
          >
            Detail
          </AppText>
          {hasDetailError ? (
            <View style={[styles.dot, styles.dotDanger]} />
          ) : hasDetailContent ? (
            <View style={[styles.dot, styles.dotBrand]} />
          ) : null}
        </Pressable>

        <View style={styles.vDivider} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buka alamat manual dan bantuan CS sinyal lemah"
          onPress={onPressLocationHelp}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <Ionicons
            name="cellular-outline"
            size={17}
            color={
              hasSignalWarning ? theme.colors.statusWarningFg : theme.colors.textSecondary
            }
          />
          <AppText
            variant="label"
            tone={hasSignalWarning ? 'warning' : 'primary'}
            numberOfLines={1}
            style={styles.label}
          >
            Sinyal Lemah
          </AppText>
          {hasSignalWarning ? <View style={[styles.dot, styles.dotWarning]} /> : null}
        </Pressable>
      </View>
      <HairlineDivider />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  wrap: {
    marginVertical: theme.spacing.xxs,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    minHeight: 48,
  },
  item: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: theme.spacing.xs,
    gap: theme.spacing.xs,
    borderRadius: theme.radii.sm,
  },
  label: {
    flexShrink: 1,
  },
  vDivider: {
    width: StyleSheet.hairlineWidth,
    height: 22,
    backgroundColor: theme.colors.dividerHairline,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotBrand: {
    backgroundColor: theme.colors.textBrand,
  },
  dotDanger: {
    backgroundColor: theme.colors.statusDangerFg,
  },
  dotWarning: {
    backgroundColor: theme.colors.statusWarningFg,
  },
  pressed: {
    opacity: 0.72,
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
});
