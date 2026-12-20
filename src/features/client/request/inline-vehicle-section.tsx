import { ActivityIndicator, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { CustomIcon } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import type {
  InlineVehicleDraft,
  InlineVehicleErrors,
} from '@/features/client/request/booking-logic';
import type { ClientVehicle, VehicleType } from '@/features/client/service';
import { VehiclePhoto } from '@/features/vehicles/components/vehicle-photo';
import {
  VEHICLE_TYPE_OPTIONS,
  getVehicleTypeMeta,
} from '@/features/vehicles/constants';
import type { PickedVehiclePhoto } from '@/features/vehicles/photo';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export interface InlineVehicleSectionProps {
  vehicles: ClientVehicle[];
  vehicleId: string | null;
  selectedVehicle: ClientVehicle | null;
  useInlineVehicle: boolean;
  inlineVehicle: InlineVehicleDraft;
  inlineVehicleErrors: InlineVehicleErrors;
  vehicleError: string | null;
  showErrors: boolean;
  photoBusy: boolean;
  pickedInlinePhoto: PickedVehiclePhoto | null;
  onSelectVehicle: (id: string) => void;
  onSetUseInlineVehicle: (useInline: boolean) => void;
  onUpdateInlineVehicle: (patch: Partial<InlineVehicleDraft>) => void;
  onAttachVehiclePhoto: () => void;
  onPickInlinePhoto: () => void;
  onRemoveInlinePhoto: () => void;
}

function TypeVisual({ type, size = 26 }: { type: VehicleType; size?: number }) {
  const { theme } = useAppTheme();
  if (type === 'motor' || type === 'mobil') {
    return (
      <CustomIcon
        name={type === 'motor' ? 'tier-motor' : 'tier-mobil'}
        size={size}
        badge="squircle"
        badgeSize={Math.round(size * 1.45)}
        badgeTone="brand"
      />
    );
  }
  const badgeSize = Math.round(size * 1.45);
  return (
    <View
      style={{
        width: badgeSize,
        height: badgeSize,
        borderRadius: Math.round(badgeSize * 0.28),
        backgroundColor: theme.colors.brandSurfaceSubtle,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons
        name="cube-outline"
        size={Math.round(size * 0.68)}
        color={theme.colors.textBrand}
      />
    </View>
  );
}

/**
 * Pemilihan kendaraan dari Garasi ATAU form ringkas inline di Langkah 2.
 * Jika Garasi kosong, form inline otomatis tampil dan tersimpan ke Garasi saat konfirmasi final.
 */
export function InlineVehicleSection({
  vehicles,
  vehicleId,
  selectedVehicle,
  useInlineVehicle,
  inlineVehicle,
  inlineVehicleErrors,
  vehicleError,
  showErrors,
  photoBusy,
  pickedInlinePhoto,
  onSelectVehicle,
  onSetUseInlineVehicle,
  onUpdateInlineVehicle,
  onAttachVehiclePhoto,
  onPickInlinePhoto,
  onRemoveInlinePhoto,
}: InlineVehicleSectionProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  if (useInlineVehicle) {
    return (
      <Surface variant="default" padding="md" style={styles.inlineCard}>
        <View style={styles.inlineHeader}>
          <View style={styles.inlineHeaderCopy}>
            <AppText variant="bodyStrong" tone="primary">
              Detail kendaraan baru
            </AppText>
            <AppText variant="caption" tone="secondary">
              Akan tersimpan otomatis ke Garasimu saat memesan.
            </AppText>
          </View>
          {vehicles.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Pilih dari Garasi"
              hitSlop={8}
              onPress={() => onSetUseInlineVehicle(false)}
              style={({ pressed }) => [styles.switchLink, pressed && styles.pressed]}
            >
              <AppText variant="caption" tone="brand">
                Pilih Garasi
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.typeGrid}>
          {VEHICLE_TYPE_OPTIONS.map((item) => {
            const active = item.key === inlineVehicle.type;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Jenis kendaraan ${item.label}`}
                onPress={() => onUpdateInlineVehicle({ type: item.key })}
                style={({ pressed }) => [
                  styles.typeCard,
                  active && styles.typeCardActive,
                  pressed && styles.pressed,
                ]}
              >
                <TypeVisual type={item.key} size={22} />
                <AppText
                  variant="label"
                  tone={active ? 'brand' : 'primary'}
                  numberOfLines={1}
                >
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField
              variant="filled"
              label="Merek"
              required
              value={inlineVehicle.brand}
              onChangeText={(text) => onUpdateInlineVehicle({ brand: text })}
              placeholder="Honda"
              error={inlineVehicleErrors.brandError}
              showError={showErrors}
            />
          </View>
          <View style={styles.col}>
            <TextField
              variant="filled"
              label="Model"
              required
              value={inlineVehicle.model}
              onChangeText={(text) => onUpdateInlineVehicle({ model: text })}
              placeholder="Vario 160"
              error={inlineVehicleErrors.modelError}
              showError={showErrors}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.colWide}>
            <TextField
              variant="filled"
              label="Nomor polisi"
              required
              value={inlineVehicle.licensePlate}
              onChangeText={(text) => onUpdateInlineVehicle({ licensePlate: text })}
              placeholder="B 1234 XYZ"
              autoCapitalize="characters"
              error={inlineVehicleErrors.plateError}
              showError={showErrors}
            />
          </View>
          <View style={styles.colNarrow}>
            <TextField
              variant="filled"
              label="Tahun"
              value={inlineVehicle.year}
              onChangeText={(text) => onUpdateInlineVehicle({ year: text })}
              placeholder="2023"
              keyboardType="number-pad"
              maxLength={4}
              error={inlineVehicleErrors.yearError}
              showError={showErrors}
            />
          </View>
        </View>

        {pickedInlinePhoto ? (
          <View style={styles.photoPreviewRow}>
            <Image
              source={{ uri: pickedInlinePhoto.uri }}
              style={styles.photoThumb}
              contentFit="cover"
              transition={150}
            />
            <View style={styles.photoPreviewCopy}>
              <AppText variant="label" tone="primary">
                Foto siap diunggah
              </AppText>
              <View style={styles.photoActionsInline}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ganti foto kendaraan baru"
                  hitSlop={8}
                  onPress={onPickInlinePhoto}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <AppText variant="caption" tone="brand">
                    Ganti foto
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Hapus foto kendaraan baru"
                  hitSlop={8}
                  onPress={onRemoveInlinePhoto}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <AppText variant="caption" tone="danger">
                    Hapus
                  </AppText>
                </Pressable>
              </View>
            </View>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tambah foto kendaraan opsional"
            onPress={onPickInlinePhoto}
            style={({ pressed }) => [styles.photoAddBtn, pressed && styles.pressed]}
          >
            <Ionicons name="camera-outline" size={18} color={theme.colors.textBrand} />
            <AppText variant="caption" tone="brand">
              Tambah foto kendaraan (opsional)
            </AppText>
          </Pressable>
        )}
      </Surface>
    );
  }

  return (
    <View style={styles.garageWrap}>
      <View style={styles.garageList}>
        {vehicles.map((vehicle) => {
          const active = vehicle.id === vehicleId;
          const meta = getVehicleTypeMeta(vehicle.type);
          return (
            <Pressable
              key={vehicle.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${vehicle.brand} ${vehicle.model}, plat ${vehicle.license_plate}`}
              onPress={() => onSelectVehicle(vehicle.id)}
              style={({ pressed }) => [
                styles.garageCard,
                active && styles.garageCardActive,
                pressed && styles.pressed,
              ]}
            >
              <TypeVisual type={vehicle.type} size={24} />
              <View style={styles.garageCopy}>
                <AppText variant="bodyStrong" tone={active ? 'brand' : 'primary'} numberOfLines={1}>
                  {`${vehicle.brand} ${vehicle.model}`}
                </AppText>
                <View style={styles.garageMetaRow}>
                  <View style={styles.plateBadge}>
                    <AppText variant="caption" style={styles.plateText}>
                      {vehicle.license_plate}
                    </AppText>
                  </View>
                  <AppText variant="caption" tone="muted">
                    {vehicle.year ? `${meta.label} · ${vehicle.year}` : meta.label}
                  </AppText>
                </View>
              </View>
              <Ionicons
                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={active ? theme.colors.actionPrimaryBg : theme.colors.borderDefault}
              />
            </Pressable>
          );
        })}
      </View>

      {selectedVehicle ? (
        <View style={styles.selectedPhotoBar}>
          <View style={styles.selectedThumbWrap}>
            <VehiclePhoto
              value={selectedVehicle.photo_url}
              height={48}
              emptyLabel={null}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              selectedVehicle.photo_url
                ? 'Ganti foto kendaraan'
                : 'Tambah foto kendaraan'
            }
            disabled={photoBusy}
            onPress={onAttachVehiclePhoto}
            style={({ pressed }) => [
              styles.selectedPhotoAction,
              pressed && styles.pressed,
            ]}
          >
            {photoBusy ? (
              <ActivityIndicator size="small" color={theme.colors.textBrand} />
            ) : (
              <Ionicons name="camera-outline" size={16} color={theme.colors.textBrand} />
            )}
            <AppText variant="caption" tone="brand">
              {photoBusy
                ? 'Mengunggah foto…'
                : selectedVehicle.photo_url
                  ? 'Ganti foto kendaraan'
                  : 'Tambah foto kendaraan (opsional)'}
            </AppText>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tambah kendaraan baru"
        onPress={() => onSetUseInlineVehicle(true)}
        style={({ pressed }) => [styles.addNewBtn, pressed && styles.pressed]}
      >
        <Ionicons name="add-circle-outline" size={18} color={theme.colors.textBrand} />
        <AppText variant="label" tone="brand">
          Tambah kendaraan baru
        </AppText>
      </Pressable>

      {showErrors && vehicleError ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={theme.colors.statusDangerFg} />
          <AppText variant="caption" tone="danger" style={styles.flexCopy}>
            {vehicleError}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  inlineCard: {
    gap: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
  },
  inlineHeader: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  inlineHeaderCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  switchLink: {
    minHeight: 32,
    justifyContent: 'center' as const,
    paddingHorizontal: theme.spacing.xs,
  },
  typeGrid: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  typeCard: {
    flex: 1,
    minHeight: 74,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    borderWidth: 1.5,
    borderColor: theme.colors.transparent,
  },
  typeCardActive: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.actionPrimaryBg,
  },
  twoCol: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  col: {
    flex: 1,
  },
  colWide: {
    flex: 1.4,
  },
  colNarrow: {
    flex: 0.9,
  },
  photoAddBtn: {
    minHeight: theme.touchTarget.min,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
  },
  photoPreviewRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
  photoThumb: {
    width: 64,
    height: 48,
    borderRadius: theme.radii.sm,
  },
  photoPreviewCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  photoActionsInline: {
    flexDirection: 'row' as const,
    gap: theme.spacing.lg,
  },
  garageWrap: {
    gap: theme.spacing.sm,
  },
  garageList: {
    gap: theme.spacing.sm,
  },
  garageCard: {
    minHeight: 64,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.lg,
    borderCurve: theme.components.card.borderCurve,
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1.5,
    borderColor: theme.colors.borderDefault,
  },
  garageCardActive: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.actionPrimaryBg,
  },
  garageCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  garageMetaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    flexWrap: 'wrap' as const,
  },
  plateBadge: {
    backgroundColor: theme.colors.bgInverse,
    borderRadius: theme.radii.xs,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 1,
  },
  plateText: {
    ...theme.tabularNums,
    fontFamily: theme.fontFamily.bold,
    color: theme.colors.textInverse,
  },
  selectedPhotoBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  selectedThumbWrap: {
    width: 64,
    borderRadius: theme.radii.sm,
    overflow: 'hidden' as const,
  },
  selectedPhotoAction: {
    flex: 1,
    minHeight: theme.touchTarget.min,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
  },
  addNewBtn: {
    minHeight: theme.touchTarget.min,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.borderDefault,
    backgroundColor: theme.colors.bgSurface,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
  },
  errorRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  flexCopy: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
