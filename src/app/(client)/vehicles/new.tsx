import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { CustomIcon } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { LoadingState } from '@/components/ui/state';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import {
  createVehicle,
  getMyId,
  getVehicle,
  updateVehicle,
  type VehicleType,
} from '@/features/client/service';
import { VehiclePhoto } from '@/features/vehicles/components/vehicle-photo';
import {
  VEHICLE_TYPE_OPTIONS,
  getVehicleTypeMeta,
} from '@/features/vehicles/constants';
import {
  deleteVehiclePhoto,
  pickVehiclePhoto,
  uploadVehiclePhoto,
  type PickedVehiclePhoto,
} from '@/features/vehicles/photo';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const TYPES = VEHICLE_TYPE_OPTIONS;

function VehicleTypeVisual({ type, size = 36 }: { type: VehicleType; size?: number }) {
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
      <Ionicons name="cube-outline" size={Math.round(size * 0.65)} color={theme.colors.textBrand} />
    </View>
  );
}

export default function VehicleFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const isEdit = Boolean(id);

  const [type, setType] = useState<VehicleType>('motor');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [plate, setPlate] = useState('');
  const [notes, setNotes] = useState('');
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [pickedPhoto, setPickedPhoto] = useState<PickedVehiclePhoto | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const vehicle = await getVehicle(id);
        if (cancelled || !vehicle) return;
        setType(vehicle.type);
        setBrand(vehicle.brand);
        setModel(vehicle.model);
        setYear(vehicle.year ? String(vehicle.year) : '');
        setPlate(vehicle.license_plate);
        setNotes(vehicle.notes ?? '');
        setPhotoPath(vehicle.photo_url);
      } catch (error) {
        showToast({
          tone: 'danger',
          title: 'Gagal memuat kendaraan',
          message: error instanceof Error ? error.message : 'Coba lagi.',
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, showToast]);

  const choosePhoto = async () => {
    try {
      const picked = await pickVehiclePhoto();
      if (!picked) return;
      setPickedPhoto(picked);
      setPhotoRemoved(false);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: 'Gagal memilih foto',
        message: error instanceof Error ? error.message : 'Coba lagi beberapa saat lagi.',
      });
    }
  };

  const removePhoto = () => {
    setPickedPhoto(null);
    setPhotoPath(null);
    setPhotoRemoved(true);
  };

  const brandError = !brand.trim() ? 'Merek wajib diisi.' : null;
  const modelError = !model.trim() ? 'Model wajib diisi.' : null;
  const plateError = !plate.trim() ? 'Nomor polisi wajib diisi.' : null;
  const parsedYear = year.trim() ? Number(year.trim()) : null;
  const yearError =
    parsedYear != null && (Number.isNaN(parsedYear) || parsedYear < 1980 || parsedYear > 2100)
      ? 'Tahun kendaraan harus antara 1980 dan 2100.'
      : null;

  const save = async () => {
    setSubmitted(true);
    if (brandError || modelError || plateError || yearError) {
      showToast({
        tone: 'warning',
        title: 'Periksa data kendaraan',
        message: brandError ?? modelError ?? plateError ?? yearError ?? 'Lengkapi kolom wajib.',
      });
      return;
    }

    setSaving(true);
    let uploadedPath: string | null = null;
    try {
      let photoUrl = photoPath;
      let replacedPhoto: string | null = null;

      if (pickedPhoto) {
        const ownerId = await getMyId();
        uploadedPath = await uploadVehiclePhoto(ownerId, pickedPhoto);
        photoUrl = uploadedPath;
        replacedPhoto = photoPath;
      } else if (photoRemoved) {
        replacedPhoto = photoPath;
        photoUrl = null;
      }

      const payload = {
        type,
        brand: brand.trim(),
        model: model.trim(),
        year: parsedYear,
        license_plate: plate.trim().toUpperCase(),
        notes: notes.trim() || null,
        photo_url: photoUrl,
      };
      if (isEdit && id) await updateVehicle(id, payload);
      else await createVehicle(payload);

      if (replacedPhoto) await deleteVehiclePhoto(replacedPhoto);
      showToast({
        tone: 'success',
        title: isEdit ? 'Perubahan disimpan' : 'Kendaraan ditambahkan',
        message: `${payload.brand} ${payload.model} siap dipakai di form bantuan.`,
      });
      router.back();
    } catch (error) {
      if (uploadedPath) await deleteVehiclePhoto(uploadedPath);
      showToast({
        tone: 'danger',
        title: 'Gagal menyimpan',
        message: error instanceof Error ? error.message : 'Coba lagi beberapa saat lagi.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Kendaraan" />
        <LoadingState message="Memuat data kendaraan..." />
      </View>
    );
  }

  const activeMeta = getVehicleTypeMeta(type);
  const previewTitle =
    brand.trim() || model.trim()
      ? `${brand.trim()} ${model.trim()}`.trim()
      : 'Nama kendaraanmu';

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={isEdit ? 'Ubah Kendaraan' : 'Tambah Kendaraan'}
        subtitle="Data ini mempercepat permintaan bantuan"
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Surface variant="elevated" padding="md" style={styles.preview}>
            <VehicleTypeVisual type={type} size={34} />
            <View style={styles.previewCopy}>
              <AppText variant="overline" tone="muted">
                {activeMeta.label.toUpperCase()}
                {parsedYear ? ` · ${parsedYear}` : ''}
              </AppText>
              <AppText variant="title" numberOfLines={1}>
                {previewTitle}
              </AppText>
              <View style={styles.previewPlate}>
                <AppText variant="label" style={styles.previewPlateText}>
                  {plate.trim() ? plate.trim().toUpperCase() : 'B 1234 XYZ'}
                </AppText>
              </View>
            </View>
          </Surface>

          <View style={styles.block}>
            <AppText variant="label">Jenis kendaraan</AppText>
            <View style={styles.typeGrid}>
              {TYPES.map((item) => {
                const selected = item.key === type;
                return (
                  <Pressable
                    key={item.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Pilih jenis ${item.label}`}
                    onPress={() => setType(item.key)}
                    style={({ pressed }) => [
                      styles.typeCard,
                      selected && styles.typeCardSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <VehicleTypeVisual type={item.key} size={28} />
                    <AppText
                      variant="label"
                      tone={selected ? 'brand' : 'primary'}
                      numberOfLines={1}
                    >
                      {item.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.block}>
            <AppText variant="label">Foto kendaraan (opsional)</AppText>
            <View style={styles.photoCard}>
              {pickedPhoto ? (
                <Image
                  source={{ uri: pickedPhoto.uri }}
                  style={styles.photoPreview}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <VehiclePhoto
                  value={photoPath}
                  height={156}
                  emptyLabel="Tambahkan foto kendaraan"
                />
              )}
              <View style={styles.photoActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    pickedPhoto || photoPath ? 'Ganti foto kendaraan' : 'Pilih foto kendaraan'
                  }
                  onPress={() => void choosePhoto()}
                  style={({ pressed }) => [styles.photoAction, pressed && styles.pressed]}
                >
                  <Ionicons name="camera-outline" size={17} color={theme.colors.statusInfoFg} />
                  <AppText variant="label" tone="info">
                    {pickedPhoto || photoPath ? 'Ganti Foto' : 'Pilih Foto'}
                  </AppText>
                </Pressable>
                {pickedPhoto || photoPath ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Hapus foto kendaraan"
                    onPress={removePhoto}
                    style={({ pressed }) => [
                      styles.photoAction,
                      styles.photoRemove,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons name="trash-outline" size={17} color={theme.colors.statusDangerFg} />
                    <AppText variant="label" tone="danger">
                      Hapus
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          <AppText variant="overline" tone="muted">
            IDENTITAS KENDARAAN
          </AppText>

          <TextField
            variant="filled"
            label="Merek"
            required
            value={brand}
            onChangeText={setBrand}
            placeholder="Contoh: Honda"
            error={brandError}
            showError={submitted}
          />
          <TextField
            variant="filled"
            label="Model"
            required
            value={model}
            onChangeText={setModel}
            placeholder="Contoh: Vario 160"
            error={modelError}
            showError={submitted}
          />
          <View style={styles.twoColumns}>
            <View style={styles.col}>
              <TextField
                variant="filled"
                label="Tahun"
                value={year}
                onChangeText={setYear}
                placeholder="2023"
                keyboardType="number-pad"
                error={yearError}
                showError={submitted}
              />
            </View>
            <View style={styles.col}>
              <TextField
                variant="filled"
                label="Nomor polisi"
                required
                value={plate}
                onChangeText={setPlate}
                placeholder="B 1234 XYZ"
                autoCapitalize="characters"
                error={plateError}
                showError={submitted}
              />
            </View>
          </View>
          <TextField
            variant="filled"
            label="Catatan (opsional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Contoh: warna hitam, ada stiker di spakbor"
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <StickyFooter>
        <Button
          label={isEdit ? 'Simpan Perubahan' : 'Simpan Kendaraan'}
          icon="checkmark-circle-outline"
          shape="pill"
          size="cta"
          loading={saving}
          onPress={() => void save()}
        />
      </StickyFooter>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  flex: { flex: 1 },
  content: {
    padding: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.lg,
  },
  preview: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
  },
  previewCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  previewPlate: {
    alignSelf: 'flex-start' as const,
    marginTop: 2,
    backgroundColor: theme.colors.bgInverse,
    borderRadius: theme.radii.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
  },
  previewPlateText: {
    ...theme.tabularNums,
    color: theme.colors.textInverse,
    letterSpacing: 0.8,
  },
  block: {
    gap: theme.spacing.sm,
  },
  typeGrid: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  typeCard: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1.5,
    borderColor: theme.colors.borderSubtle,
  },
  typeCardSelected: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.actionPrimaryBg,
  },
  twoColumns: {
    flexDirection: 'row' as const,
    gap: theme.spacing.md,
  },
  col: {
    flex: 1,
  },
  photoCard: {
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    borderWidth: 1,
    borderColor: theme.colors.borderDefault,
    backgroundColor: theme.colors.bgSurface,
    overflow: 'hidden' as const,
  },
  photoPreview: {
    width: '100%' as const,
    height: 156,
  },
  photoActions: {
    flexDirection: 'row' as const,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
  },
  photoAction: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    minHeight: theme.touchTarget.min,
  },
  photoRemove: {
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.borderSubtle,
  },
  pressed: { opacity: 0.78 },
});
