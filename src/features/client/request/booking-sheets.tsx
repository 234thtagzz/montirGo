import { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { CustomIcon, type ServiceIconName } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider, ListRow } from '@/components/ui/list-row';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField, type TextFieldRef } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import { SERVICE_CUSTOM_ICON } from '@/features/client/components/service-grid';
import type { BookingSheetKind, DetailFocusField } from '@/features/client/request/use-new-request';
import type { ClientVehicle } from '@/features/client/service';
import { TRIAGE_CATEGORIES } from '@/features/service-request/categories';
import { VehicleProfileCard } from '@/features/vehicles/components/vehicle-profile-card';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { openPhoneDialer, openWhatsApp } from '@/utils/whatsapp';

export interface BookingSheetsProps {
  activeSheet: BookingSheetKind;
  focusField: DetailFocusField;
  onClose: () => void;
  categoryKey: string;
  onSelectCategory: (key: string) => void;
  vehicles: ClientVehicle[];
  vehicleId: string | null;
  selectedVehicle: ClientVehicle | null;
  photoBusy: boolean;
  onSelectVehicle: (id: string | null) => void;
  onAttachVehiclePhoto: () => void;
  onAddVehicle: () => void;
  issue: string;
  onChangeIssue: (text: string) => void;
  symptoms: string;
  onChangeSymptoms: (text: string) => void;
  contactPhone: string;
  onChangePhone: (text: string) => void;
  notes: string;
  onChangeNotes: (text: string) => void;
  issueError: string | null;
  phoneError: string | null;
  submitted: boolean;
  coords: { lat: number; lng: number } | null;
  address: string;
  onChangeAddress: (text: string) => void;
  locating: boolean;
  locationError: string | null;
  coordsError: string | null;
  networkError: string | null;
  csWhatsApp: string | null;
  onDetectLocation: () => void;
}

/**
 * Empat secondary BottomSheet untuk alur Map-First Booking:
 * Ubah Kategori, Pilih Kendaraan, Detail & Catatan, serta Alamat & Bantuan CS.
 */
export function BookingSheets({
  activeSheet,
  focusField,
  onClose,
  categoryKey,
  onSelectCategory,
  vehicles,
  vehicleId,
  selectedVehicle,
  photoBusy,
  onSelectVehicle,
  onAttachVehiclePhoto,
  onAddVehicle,
  issue,
  onChangeIssue,
  symptoms,
  onChangeSymptoms,
  contactPhone,
  onChangePhone,
  notes,
  onChangeNotes,
  issueError,
  phoneError,
  submitted,
  coords,
  address,
  onChangeAddress,
  locating,
  locationError,
  coordsError,
  networkError,
  csWhatsApp,
  onDetectLocation,
}: BookingSheetsProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();

  const issueRef = useRef<TextFieldRef>(null);
  const phoneRef = useRef<TextFieldRef>(null);

  useEffect(() => {
    if (activeSheet !== 'detail' || !focusField) return;
    const timer = setTimeout(() => {
      const target = focusField === 'phone' ? phoneRef.current : issueRef.current;
      target?.focus();
    }, 200);
    return () => clearTimeout(timer);
  }, [activeSheet, focusField]);

  const handleWhatsAppCs = async () => {
    const res = await openWhatsApp(
      csWhatsApp,
      `Halo CS MontirGo, saya butuh bantuan darurat.\nKeluhan: ${issue || '-'}\nAlamat/patokan: ${address || '-'}`,
    );
    if (!res.ok) {
      showToast({
        tone: 'warning',
        title: 'WhatsApp CS tidak tersedia',
        message: res.error ?? 'Gunakan tombol Telepon CS.',
      });
    }
  };

  const handleCallCs = async () => {
    const res = await openPhoneDialer(csWhatsApp);
    if (!res.ok) {
      showToast({
        tone: 'warning',
        title: 'Gagal membuka telepon',
        message: res.error ?? 'Nomor CS belum dikonfigurasi.',
      });
    }
  };

  const locationIssueMsg = locationError ?? networkError ?? coordsError;
  const locationBannerTone = locationIssueMsg
    ? theme.tones.warning
    : coords
      ? theme.tones.success
      : theme.tones.info;

  return (
    <>
      <BottomSheet
        visible={activeSheet === 'category'}
        onClose={onClose}
        title="Pilih Jenis Keluhan"
        subtitle="Pilih masalah utama agar montir membawa peralatan yang tepat."
      >
        <View style={styles.categoryGrid}>
          {TRIAGE_CATEGORIES.map((category) => {
            const active = category.key === categoryKey;
            const iconName: ServiceIconName = SERVICE_CUSTOM_ICON[category.key] ?? 'montir';
            return (
              <Pressable
                key={category.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={category.label}
                onPress={() => {
                  onSelectCategory(category.key);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.categoryTile,
                  active && styles.categoryTileActive,
                  pressed && styles.pressed,
                ]}
              >
                <CustomIcon
                  name={iconName}
                  size={34}
                  badge="squircle"
                  badgeSize={52}
                  badgeTone={active ? 'surface' : 'brand'}
                />
                <AppText
                  variant="caption"
                  tone={active ? 'brand' : 'primary'}
                  align="center"
                  numberOfLines={2}
                  style={styles.categoryLabel}
                >
                  {category.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      <BottomSheet
        visible={activeSheet === 'vehicle'}
        onClose={onClose}
        scrollable
        title="Pilih Kendaraan"
        subtitle="Bantu montir mengenali jenis dan plat kendaraanmu."
        footer={
          <View style={styles.footerRow}>
            <Button
              label="Tambah Baru"
              variant="outlineBrand"
              size="md"
              shape="pill"
              icon="add-circle-outline"
              onPress={() => {
                onClose();
                onAddVehicle();
              }}
              style={styles.flexBtn}
            />
            <Button
              label="Selesai"
              variant="primary"
              size="md"
              shape="pill"
              onPress={onClose}
              style={styles.flexBtn}
            />
          </View>
        }
      >
        <View style={styles.vehicleList}>
          <ListRow
            title="Tanpa kendaraan"
            subtitle="Lanjutkan tanpa menautkan data garasi"
            icon="help-circle-outline"
            iconTone="neutral"
            selected={vehicleId === null}
            showChevron={false}
            showDivider={vehicles.length > 0}
            onPress={() => onSelectVehicle(null)}
            style={styles.vehicleRow}
          />
          {vehicles.map((vehicle, index) => {
            const active = vehicle.id === vehicleId;
            return (
              <ListRow
                key={vehicle.id}
                title={`${vehicle.brand} ${vehicle.model}`}
                subtitle={`${vehicle.type === 'mobil' ? 'Mobil' : 'Motor'} · ${vehicle.license_plate}`}
                icon={vehicle.type === 'mobil' ? 'car-outline' : 'bicycle-outline'}
                iconTone={active ? 'brand' : 'neutral'}
                selected={active}
                showChevron={false}
                showDivider={index < vehicles.length - 1 && !active}
                onPress={() => onSelectVehicle(vehicle.id)}
                style={styles.vehicleRow}
              />
            );
          })}
        </View>

        {selectedVehicle ? (
          <View style={styles.vehiclePreview}>
            <VehicleProfileCard
              variant="compact"
              photo={selectedVehicle.photo_url}
              type={selectedVehicle.type}
              brand={selectedVehicle.brand}
              model={selectedVehicle.model}
              year={selectedVehicle.year}
              plate={selectedVehicle.license_plate}
              notes={selectedVehicle.notes}
              footer={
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
                    styles.photoBtn,
                    pressed && styles.pressed,
                    photoBusy && styles.photoBtnDisabled,
                  ]}
                >
                  {photoBusy ? (
                    <ActivityIndicator size="small" color={theme.colors.textBrand} />
                  ) : (
                    <Ionicons name="camera-outline" size={15} color={theme.colors.textBrand} />
                  )}
                  <AppText variant="caption" tone="brand">
                    {photoBusy
                      ? 'Mengunggah foto…'
                      : selectedVehicle.photo_url
                        ? 'Ganti foto kendaraan'
                        : 'Tambah foto kendaraan'}
                  </AppText>
                </Pressable>
              }
            />
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={activeSheet === 'detail'}
        onClose={onClose}
        scrollable
        title="Detail & Catatan"
        subtitle="Lengkapi keluhan dan nomor WhatsApp aktif agar montir mudah menghubungimu."
        footer={
          <Button
            label="Simpan Detail"
            variant="primary"
            size="cta"
            shape="pill"
            onPress={onClose}
          />
        }
      >
        <TextField
          label="Keluhan utama kendaraan"
          variant="filled"
          required
          multiline
          inputRef={issueRef}
          value={issue}
          onChangeText={onChangeIssue}
          placeholder="Contoh: mesin mati mendadak, ban belakang bocor"
          error={issueError}
          showError={submitted || focusField === 'issue'}
        />

        <TextField
          label="Nomor WhatsApp aktif"
          variant="filled"
          required
          inputRef={phoneRef}
          value={contactPhone}
          onChangeText={onChangePhone}
          placeholder="08xxxxxxxxxx"
          keyboardType="phone-pad"
          leftIcon="logo-whatsapp"
          hint="Montir menghubungi nomor ini sebelum berangkat."
          error={phoneError}
          showError={submitted || focusField === 'phone'}
        />

        <TextField
          label="Gejala tambahan"
          variant="filled"
          value={symptoms}
          onChangeText={onChangeSymptoms}
          placeholder="Contoh: lampu indikator aki menyala (opsional)"
        />

        <TextField
          label="Catatan untuk montir"
          variant="filled"
          multiline
          value={notes}
          onChangeText={onChangeNotes}
          placeholder="Contoh: parkir di sisi kanan portal, bawa dongkrak (opsional)"
        />
      </BottomSheet>

      <BottomSheet
        visible={activeSheet === 'location'}
        onClose={onClose}
        scrollable
        title="Alamat & Bantuan CS"
        subtitle="Tambahkan patokan lokasi yang jelas atau hubungi CS jika sinyal GPS lemah."
        footer={
          <Button
            label="Gunakan Alamat Ini"
            variant="primary"
            size="cta"
            shape="pill"
            onPress={onClose}
          />
        }
      >
        <Surface
          variant="subtle"
          padding="md"
          style={[
            styles.locationBanner,
            {
              backgroundColor: locationBannerTone.bg,
              borderColor: locationBannerTone.border,
            },
          ]}
        >
          <Ionicons
            name={
              locationIssueMsg
                ? 'alert-circle'
                : coords
                  ? 'checkmark-circle'
                  : 'locate-outline'
            }
            size={20}
            color={locationBannerTone.fg}
          />
          <View style={styles.locationBannerCopy}>
            <AppText variant="label" style={{ color: locationBannerTone.fg }}>
              {locationIssueMsg
                ? 'Perhatian Lokasi / Koneksi'
                : coords
                  ? 'Titik pin di peta siap digunakan'
                  : 'Pin lokasi belum ditentukan'}
            </AppText>
            <AppText variant="caption" tone="secondary" tabular={Boolean(coords && !locationIssueMsg)}>
              {locationIssueMsg ??
                (coords
                  ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
                  : 'Ketuk Deteksi Ulang GPS atau geser pin di peta.')}
            </AppText>
          </View>
        </Surface>

        <TextField
          label="Alamat / patokan lokasi"
          variant="filled"
          value={address}
          onChangeText={onChangeAddress}
          placeholder="Contoh: Depan Indomaret Jl. Sudirman, dekat halte"
          leftIcon="location-outline"
          hint="Isi patokan jelas jika berada di area basement, tol, atau gang."
        />

        <Button
          label={locating ? 'Mengambil GPS…' : 'Deteksi Ulang GPS'}
          variant="outlineBrand"
          size="md"
          shape="pill"
          icon="locate-outline"
          loading={locating}
          disabled={locating}
          onPress={onDetectLocation}
        />

        <HairlineDivider style={styles.csDivider} />

        <View style={styles.csSection}>
          <AppText variant="label" tone="secondary">
            Jalur Darurat (Sinyal Lemah / Gagal Kirim)
          </AppText>
          <View style={styles.footerRow}>
            <Button
              label="WhatsApp CS"
              variant="whatsapp"
              size="md"
              shape="pill"
              icon="logo-whatsapp"
              onPress={() => void handleWhatsAppCs()}
              style={styles.flexBtn}
            />
            <Button
              label="Telepon CS"
              variant="secondary"
              size="md"
              shape="pill"
              icon="call-outline"
              onPress={() => void handleCallCs()}
              style={styles.flexBtn}
            />
          </View>
        </View>
      </BottomSheet>
    </>
  );
}

const createStyles = (theme: AppTheme) => ({
  categoryGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    rowGap: theme.spacing.md,
  },
  categoryTile: {
    width: '31.5%' as const,
    minHeight: 88,
    alignItems: 'center' as const,
    justifyContent: 'flex-start' as const,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    borderWidth: 1.5,
    borderColor: theme.colors.transparent,
    gap: theme.spacing.xs,
  },
  categoryTileActive: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.brandBorderSubtle,
  },
  categoryLabel: {
    fontFamily: theme.fontFamily.semibold,
    lineHeight: 16,
  },
  vehicleList: {
    gap: theme.spacing.xs,
  },
  vehicleRow: {
    paddingHorizontal: theme.spacing.sm,
  },
  vehiclePreview: {
    marginTop: theme.spacing.sm,
  },
  photoBtn: {
    alignSelf: 'flex-start' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    marginTop: theme.spacing.xs,
  },
  photoBtnDisabled: {
    opacity: 0.6,
  },
  locationBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    borderWidth: 1,
  },
  locationBannerCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  csDivider: {
    marginVertical: theme.spacing.xs,
  },
  csSection: {
    gap: theme.spacing.sm,
  },
  footerRow: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
