import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Badge } from '@/components/ui/badge';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider, ListRow } from '@/components/ui/list-row';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { ThemeSwitcher } from '@/components/ui/theme-switcher';
import { MAX_WORKSHOP_PHOTOS } from '@/features/mechanic/photo';
import type { CertificationDraft } from '@/features/mechanic/profile/use-mechanic-profile';
import type { MechanicReview } from '@/features/mechanic/service';
import { VEHICLE_SPECIALIZATION_OPTIONS } from '@/features/mechanic/specializations';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatDateTime, formatIdentityNumber } from '@/utils/format';

type ProfileEditorSheet = 'identity' | 'vehicle' | 'workshop' | 'skills' | 'reviews' | null;

interface ProfileFormsSectionProps {
  fullName: string;
  onChangeFullName: (value: string) => void;
  fullNameError: string | null;
  submitAttempted: boolean;
  phone: string;
  onChangePhone: (value: string) => void;
  identityNumber: string | null | undefined;
  bio: string;
  onChangeBio: (value: string) => void;
  experience: string;
  onChangeExperience: (value: string) => void;
  vehicleLabel: string;
  onChangeVehicleLabel: (value: string) => void;
  vehiclePlate: string;
  onChangeVehiclePlate: (value: string) => void;
  workshop: string;
  onChangeWorkshop: (value: string) => void;
  workshopAddress: string;
  onChangeWorkshopAddress: (value: string) => void;
  workshopPhotos: string[];
  workshopPhotoUrls: Record<string, string>;
  uploadingWorkshop: boolean;
  onAddWorkshopPhoto: () => void;
  onRemoveWorkshopPhoto: (path: string) => void;
  skills: string;
  onChangeSkills: (value: string) => void;
  specializations: string[];
  onToggleSpecialization: (value: string) => void;
  certifications: CertificationDraft[];
  onAddCertification: () => void;
  onUpdateCertification: (key: string, patch: Partial<CertificationDraft>) => void;
  onRemoveCertification: (key: string) => void;
  reviews: MechanicReview[];
  saving: boolean;
  onSave: () => Promise<boolean>;
  onOpenLogout: () => void;
}

export function ProfileFormsSection(props: ProfileFormsSectionProps) {
  const {
    fullName,
    onChangeFullName,
    fullNameError,
    submitAttempted,
    phone,
    onChangePhone,
    identityNumber,
    bio,
    onChangeBio,
    experience,
    onChangeExperience,
    vehicleLabel,
    onChangeVehicleLabel,
    vehiclePlate,
    onChangeVehiclePlate,
    workshop,
    onChangeWorkshop,
    workshopAddress,
    onChangeWorkshopAddress,
    workshopPhotos,
    workshopPhotoUrls,
    uploadingWorkshop,
    onAddWorkshopPhoto,
    onRemoveWorkshopPhoto,
    skills,
    onChangeSkills,
    specializations,
    onToggleSpecialization,
    certifications,
    onAddCertification,
    onUpdateCertification,
    onRemoveCertification,
    reviews,
    saving,
    onSave,
    onOpenLogout,
  } = props;

  const router = useRouter();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [activeSheet, setActiveSheet] = useState<ProfileEditorSheet>(null);

  const saveAndClose = async () => {
    const ok = await onSave();
    if (ok) setActiveSheet(null);
  };

  const identitySubtitle = [phone.trim(), experience.trim() ? `${experience.trim()} thn` : '']
    .filter(Boolean)
    .join(' · ') || 'Lengkapi nama, WA, bio, & pengalaman';

  const vehicleSubtitle =
    [vehicleLabel.trim(), vehiclePlate.trim().toUpperCase()].filter(Boolean).join(' · ') ||
    'Opsional · tampil setelah ditugaskan';

  const workshopSubtitle =
    [
      workshop.trim() || 'Nama bengkel belum diisi',
      `${workshopPhotos.length}/${MAX_WORKSHOP_PHOTOS} foto`,
    ].join(' · ');

  const skillsSubtitle = `${specializations.length} spesialisasi · ${certifications.length} sertifikasi`;

  const saveFooter = (
    <Button
      label="Simpan Perubahan"
      icon="checkmark-circle-outline"
      shape="pill"
      size="cta"
      loading={saving}
      onPress={() => void saveAndClose()}
    />
  );

  return (
    <View style={styles.wrap}>
      <AppText variant="overline" tone="muted" style={styles.groupLabel}>
        PROFIL & BENGKEL
      </AppText>
      <Surface variant="default" padding="none" style={styles.groupCard}>
        <ListRow
          icon="person-outline"
          title="Identitas & Kontak"
          subtitle={identitySubtitle}
          onPress={() => setActiveSheet('identity')}
          showDivider
        />
        <ListRow
          icon="car-outline"
          title="Kendaraan Operasional"
          subtitle={vehicleSubtitle}
          onPress={() => setActiveSheet('vehicle')}
          showDivider
        />
        <ListRow
          icon="business-outline"
          title="Bengkel & Foto"
          subtitle={workshopSubtitle}
          onPress={() => setActiveSheet('workshop')}
          showDivider
        />
        <ListRow
          icon="construct-outline"
          title="Keahlian & Sertifikasi"
          subtitle={skillsSubtitle}
          onPress={() => setActiveSheet('skills')}
          showDivider
        />
        <ListRow
          icon="chatbubbles-outline"
          iconTone="warning"
          title="Ulasan Pelanggan"
          subtitle={
            reviews.length > 0
              ? 'Lihat ulasan dan komentar dari client'
              : 'Belum ada ulasan masuk'
          }
          trailing={
            <View style={styles.reviewTrailing}>
              <Badge label={String(reviews.length)} tone="neutral" size="sm" />
              <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
            </View>
          }
          onPress={() => setActiveSheet('reviews')}
        />
      </Surface>

      <AppText variant="overline" tone="muted" style={styles.groupLabel}>
        KEUANGAN & BANTUAN
      </AppText>
      <Surface variant="default" padding="none" style={styles.groupCard}>
        <ListRow
          icon="wallet-outline"
          iconTone="success"
          title="Pendapatan & Saldo"
          subtitle="Saldo tersedia, settlement, & riwayat cair"
          onPress={() => router.push('/(mechanic)/earnings')}
          showDivider
        />
        <ListRow
          icon="card-outline"
          title="Rekening Pencairan"
          subtitle="Bank atau e-wallet tujuan pencairan"
          onPress={() => router.push('/(mechanic)/payout-accounts')}
          showDivider
        />
        <ListRow
          icon="alert-circle-outline"
          iconTone="warning"
          title="Keluhan Transaksi"
          subtitle="Laporkan kendala order ke admin"
          onPress={() => router.push('/(mechanic)/complaints')}
          showDivider
        />
        <ListRow
          icon="notifications-outline"
          title="Notifikasi"
          subtitle="Request baru & info pembayaran"
          onPress={() => router.push('/(mechanic)/notifications')}
        />
      </Surface>

      <AppText variant="overline" tone="muted" style={styles.groupLabel}>
        TAMPILAN
      </AppText>
      <Surface variant="default" padding="sm">
        <ThemeSwitcher />
      </Surface>

      <Button
        label="Keluar dari akun"
        icon="log-out-outline"
        variant="dangerSubtle"
        shape="pill"
        onPress={onOpenLogout}
        style={styles.logoutBtn}
      />

      <BottomSheet
        visible={activeSheet === 'identity'}
        onClose={() => setActiveSheet(null)}
        scrollable
        title="Identitas & Kontak"
        subtitle="Nama, WhatsApp, dan pengalaman kerja"
        footer={saveFooter}
      >
        <View style={styles.sheetBody}>
          <TextField
            variant="filled"
            label="Nama lengkap"
            required
            value={fullName}
            onChangeText={onChangeFullName}
            error={fullNameError}
            showError={submitAttempted}
          />
          <TextField
            variant="filled"
            label="Nomor WhatsApp"
            value={phone}
            onChangeText={onChangePhone}
            keyboardType="phone-pad"
            placeholder="08xx xxxx xxxx"
          />
          <ReadOnlyField
            label="Nomor identitas (KTP)"
            value={formatIdentityNumber(identityNumber)}
            helper="Permanen — nomor identitas tidak dapat diubah."
          />
          <TextField
            variant="filled"
            label="Tentang saya"
            value={bio}
            onChangeText={onChangeBio}
            placeholder="Ceritakan pengalaman dan keahlian utamamu"
            multiline
          />
          <TextField
            variant="filled"
            label="Pengalaman (tahun)"
            value={experience}
            onChangeText={onChangeExperience}
            keyboardType="number-pad"
            placeholder="5"
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={activeSheet === 'vehicle'}
        onClose={() => setActiveSheet(null)}
        scrollable
        title="Kendaraan Operasional"
        subtitle="Membantu client mengenalimu saat tiba di lokasi"
        footer={saveFooter}
      >
        <View style={styles.sheetBody}>
          <AppText variant="caption" tone="secondary">
            Hanya ditampilkan ke client setelah pengajuanmu ditugaskan pada order tersebut.
          </AppText>
          <TextField
            variant="filled"
            label="Kendaraan yang dipakai"
            value={vehicleLabel}
            onChangeText={onChangeVehicleLabel}
            placeholder="Contoh: Honda Vario 160 Hitam"
            maxLength={80}
          />
          <TextField
            variant="filled"
            label="Nomor polisi"
            value={vehiclePlate}
            onChangeText={onChangeVehiclePlate}
            placeholder="Contoh: B 1234 XYZ"
            autoCapitalize="characters"
            maxLength={20}
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={activeSheet === 'workshop'}
        onClose={() => setActiveSheet(null)}
        scrollable
        title="Bengkel & Foto"
        subtitle="Nama, alamat, serta foto tempat bengkel"
        footer={saveFooter}
      >
        <View style={styles.sheetBody}>
          <TextField
            variant="filled"
            label="Nama bengkel"
            value={workshop}
            onChangeText={onChangeWorkshop}
            placeholder="Contoh: Bengkel Berkah Jaya"
          />
          <TextField
            variant="filled"
            label="Alamat bengkel"
            value={workshopAddress}
            onChangeText={onChangeWorkshopAddress}
            placeholder="Jalan, nomor, kelurahan, kota"
            multiline
          />

          <View style={styles.photoLabelRow}>
            <AppText variant="label">Foto bengkel</AppText>
            <AppText variant="caption" tone="muted" tabular>
              {workshopPhotos.length}/{MAX_WORKSHOP_PHOTOS}
            </AppText>
          </View>
          <AppText variant="caption" tone="muted">
            Foto tempat bengkel membantumu lebih mudah dikenali client.
          </AppText>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photoRow}
          >
            {workshopPhotos.map((path, index) => (
              <View key={path} style={styles.photoItem}>
                {workshopPhotoUrls[path] ? (
                  <Image
                    source={{ uri: workshopPhotoUrls[path] }}
                    style={styles.photoImage}
                    contentFit="cover"
                    transition={150}
                  />
                ) : (
                  <View style={[styles.photoImage, styles.photoLoading]}>
                    <Ionicons
                      name="image-outline"
                      size={22}
                      color={theme.colors.textMuted}
                    />
                  </View>
                )}
                {index === 0 ? (
                  <View style={styles.coverBadge}>
                    <Badge size="sm" tone="info" label="Sampul" />
                  </View>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus foto bengkel ${index + 1}`}
                  hitSlop={8}
                  onPress={() => onRemoveWorkshopPhoto(path)}
                  style={styles.photoRemove}
                >
                  <Ionicons name="close" size={14} color={theme.colors.textInverse} />
                </Pressable>
              </View>
            ))}

            {workshopPhotos.length < MAX_WORKSHOP_PHOTOS ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tambah foto bengkel"
                disabled={uploadingWorkshop}
                onPress={onAddWorkshopPhoto}
                style={({ pressed }) => [
                  styles.photoAdd,
                  (pressed || uploadingWorkshop) && styles.pressed,
                ]}
              >
                <Ionicons
                  name={uploadingWorkshop ? 'hourglass-outline' : 'camera-outline'}
                  size={22}
                  color={theme.colors.statusInfoFg}
                />
                <AppText variant="caption" tone="info">
                  {uploadingWorkshop ? 'Mengunggah…' : 'Tambah'}
                </AppText>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={activeSheet === 'skills'}
        onClose={() => setActiveSheet(null)}
        scrollable
        title="Keahlian & Sertifikasi"
        subtitle="Spesialisasi kendaraan dan pelatihan resmi"
        footer={saveFooter}
      >
        <View style={styles.sheetBody}>
          <TextField
            variant="filled"
            label="Keahlian"
            value={skills}
            onChangeText={onChangeSkills}
            placeholder="tune-up, ganti oli, kelistrikan"
            hint="Pisahkan tiap keahlian dengan koma."
          />

          <AppText variant="label">Spesialisasi kendaraan</AppText>
          <View style={styles.chips}>
            {VEHICLE_SPECIALIZATION_OPTIONS.map((option) => {
              const active = specializations.includes(option.value);
              return (
                <Chip
                  key={option.value}
                  label={option.label}
                  icon={active ? 'checkmark-circle' : option.icon}
                  selected={active}
                  tone="info"
                  onPress={() => onToggleSpecialization(option.value)}
                />
              );
            })}
          </View>

          <HairlineDivider />

          <AppText variant="label">Sertifikasi</AppText>
          {certifications.length === 0 ? (
            <AppText variant="caption" tone="muted">
              Belum ada sertifikasi. Tambahkan pelatihan atau sertifikat keahlianmu.
            </AppText>
          ) : null}
          {certifications.map((cert, index) => (
            <Surface key={cert.key} variant="subtle" padding="md" style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <AppText variant="label">Sertifikasi {index + 1}</AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus sertifikasi ${index + 1}`}
                  hitSlop={8}
                  onPress={() => onRemoveCertification(cert.key)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={theme.colors.statusDangerFg}
                  />
                </Pressable>
              </View>
              <TextField
                variant="filled"
                label="Nama sertifikat"
                value={cert.title}
                onChangeText={(value) =>
                  onUpdateCertification(cert.key, { title: value })
                }
                placeholder="Teknisi Motor Bersertifikat"
              />
              <View style={styles.twoColumns}>
                <View style={styles.column}>
                  <TextField
                    variant="filled"
                    label="Penerbit"
                    value={cert.issuer}
                    onChangeText={(value) =>
                      onUpdateCertification(cert.key, { issuer: value })
                    }
                    placeholder="BLK / lembaga"
                  />
                </View>
                <View style={styles.column}>
                  <TextField
                    variant="filled"
                    label="Tahun"
                    value={cert.year}
                    onChangeText={(value) =>
                      onUpdateCertification(cert.key, { year: value })
                    }
                    keyboardType="number-pad"
                    placeholder="2024"
                  />
                </View>
              </View>
            </Surface>
          ))}
          <Button
            label="Tambah Sertifikasi"
            icon="add-circle-outline"
            variant="secondary"
            size="compact"
            shape="pill"
            onPress={onAddCertification}
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={activeSheet === 'reviews'}
        onClose={() => setActiveSheet(null)}
        scrollable
        title={`Ulasan Pelanggan (${reviews.length})`}
        subtitle="Rating dan komentar dari pesanan lunas"
        footer={
          <Button
            label="Tutup"
            variant="secondary"
            shape="pill"
            onPress={() => setActiveSheet(null)}
          />
        }
      >
        <View style={styles.sheetBody}>
          {reviews.length === 0 ? (
            <AppText variant="caption" tone="muted">
              Belum ada ulasan. Rating muncul setelah client mengulas pesanan lunas.
            </AppText>
          ) : (
            <Surface variant="subtle" padding="none" style={styles.groupCard}>
              {reviews.map((review, index) => (
                <View key={review.id}>
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewTop}>
                      <AppText variant="label" numberOfLines={1} style={styles.reviewName}>
                        {review.reviewer_name ?? 'Client MontirGo'}
                      </AppText>
                      <View style={styles.stars}>
                        {Array.from({ length: 5 }).map((_, starIdx) => (
                          <Ionicons
                            key={starIdx}
                            name={starIdx < review.rating ? 'star' : 'star-outline'}
                            size={13}
                            color={theme.colors.statusWarningFg}
                          />
                        ))}
                      </View>
                    </View>
                    {review.comment ? (
                      <AppText variant="caption" tone="secondary">
                        {review.comment}
                      </AppText>
                    ) : null}
                    <AppText variant="caption" tone="muted">
                      {formatDateTime(review.created_at)}
                    </AppText>
                  </View>
                  {index < reviews.length - 1 ? <HairlineDivider /> : null}
                </View>
              ))}
            </Surface>
          )}
        </View>
      </BottomSheet>
    </View>
  );
}

function ReadOnlyField({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper?: string;
}) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.readOnly}>
        <AppText variant="body" tone={value ? 'primary' : 'muted'} style={styles.readOnlyText}>
          {value || 'Belum diisi'}
        </AppText>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textMuted} />
      </View>
      {helper ? (
        <AppText variant="caption" tone="muted">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  wrap: {
    paddingHorizontal: theme.spacing.screenPadding,
    marginTop: theme.spacing.sm,
  },
  groupLabel: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
  },
  groupCard: {
    overflow: 'hidden' as const,
  },
  reviewTrailing: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  logoutBtn: {
    marginTop: theme.spacing.xl,
  },
  sheetBody: {
    gap: theme.spacing.md,
  },
  field: {
    gap: theme.spacing.xs,
  },
  readOnly: {
    minHeight: theme.components.input.minHeight,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.borderDefault,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  readOnlyText: {
    flex: 1,
  },
  photoLabelRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  photoRow: {
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.xs,
  },
  photoItem: {
    position: 'relative' as const,
  },
  photoImage: {
    width: 96,
    height: 76,
    borderRadius: theme.radii.md,
  },
  photoLoading: {
    backgroundColor: theme.colors.bgSurfaceSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  coverBadge: {
    position: 'absolute' as const,
    left: 4,
    bottom: 4,
  },
  photoRemove: {
    position: 'absolute' as const,
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.statusDangerFg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  photoAdd: {
    width: 96,
    height: 76,
    borderRadius: theme.radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed' as const,
    borderColor: theme.colors.statusInfoBorder,
    backgroundColor: theme.colors.statusInfoBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xxs,
  },
  chips: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.xs,
  },
  itemCard: {
    gap: theme.spacing.sm,
  },
  itemHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  twoColumns: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  column: {
    flex: 1,
  },
  reviewRow: {
    gap: theme.spacing.xxs,
    padding: theme.spacing.md,
  },
  reviewTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  reviewName: {
    flex: 1,
  },
  stars: {
    flexDirection: 'row' as const,
    gap: 2,
  },
  pressed: {
    opacity: 0.78,
  },
});
