import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { CustomIcon, type ServiceIconName } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { SERVICE_CUSTOM_ICON } from '@/features/client/components/service-grid';
import {
  COMMON_SYMPTOM_CHIPS,
  type BookingStep2ValidationResult,
  type InlineVehicleDraft,
} from '@/features/client/request/booking-logic';
import { InlineVehicleSection } from '@/features/client/request/inline-vehicle-section';
import { TierSelectionList } from '@/features/client/request/tier-selection-list';
import type {
  CalloutFeeTier,
  ClientVehicle,
  PlatformPricingAndSupport,
} from '@/features/client/service';
import { TRIAGE_CATEGORIES } from '@/features/service-request/categories';
import type { PickedVehiclePhoto } from '@/features/vehicles/photo';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

export interface BookingStepDetailsProps {
  address: string;
  landmark: string;
  coords: { lat: number; lng: number } | null;
  draftRestored: boolean;
  categoryKey: string | null;
  onSelectCategory: (key: string) => void;
  vehicles: ClientVehicle[];
  vehicleId: string | null;
  selectedVehicle: ClientVehicle | null;
  useInlineVehicle: boolean;
  inlineVehicle: InlineVehicleDraft;
  photoBusy: boolean;
  pickedInlinePhoto: PickedVehiclePhoto | null;
  onSelectVehicle: (id: string) => void;
  onSetUseInlineVehicle: (useInline: boolean) => void;
  onUpdateInlineVehicle: (patch: Partial<InlineVehicleDraft>) => void;
  onAttachVehiclePhoto: () => void;
  onPickInlinePhoto: () => void;
  onRemoveInlinePhoto: () => void;
  calloutTier: CalloutFeeTier;
  allowedTiers: CalloutFeeTier[];
  pricing: PlatformPricingAndSupport;
  calloutAmount: number;
  onSelectTier: (tier: CalloutFeeTier) => void;
  selectedSymptoms: string[];
  onToggleSymptom: (key: string) => void;
  issue: string;
  onChangeIssue: (text: string) => void;
  notes: string;
  onChangeNotes: (text: string) => void;
  contactPhone: string;
  onChangePhone: (text: string) => void;
  step2Submitted: boolean;
  validation: BookingStep2ValidationResult;
  networkError: string | null;
  submitting: boolean;
  onBackToStep1: () => void;
  onOpenConfirm: () => void;
}

/**
 * Langkah 2 dari 2 — Detail Permintaan Full-Screen:
 * Menampilkan seluruh konteks penting secara terbuka agar anti-salah kirim.
 */
export function BookingStepDetails({
  address,
  landmark,
  coords,
  draftRestored,
  categoryKey,
  onSelectCategory,
  vehicles,
  vehicleId,
  selectedVehicle,
  useInlineVehicle,
  inlineVehicle,
  photoBusy,
  pickedInlinePhoto,
  onSelectVehicle,
  onSetUseInlineVehicle,
  onUpdateInlineVehicle,
  onAttachVehiclePhoto,
  onPickInlinePhoto,
  onRemoveInlinePhoto,
  calloutTier,
  allowedTiers,
  pricing,
  calloutAmount,
  onSelectTier,
  selectedSymptoms,
  onToggleSymptom,
  issue,
  onChangeIssue,
  notes,
  onChangeNotes,
  contactPhone,
  onChangePhone,
  step2Submitted,
  validation,
  networkError,
  submitting,
  onBackToStep1,
  onOpenConfirm,
}: BookingStepDetailsProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const locationSummary =
    address.trim() ||
    (coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : 'Lokasi dipilih');

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Detail Permintaan"
        subtitle="Langkah 2 dari 2"
        variant="surface"
        showDivider
        onBack={onBackToStep1}
        right={draftRestored ? <Badge label="Draf dipulihkan" tone="info" size="sm" /> : undefined}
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
          {/* Blok 1 — Ringkasan Lokasi */}
          <Surface variant="default" padding="md" style={styles.locationCard}>
            <View style={styles.locationIcon}>
              <Ionicons name="location" size={18} color={theme.colors.textBrand} />
            </View>
            <View style={styles.flexCopy}>
              <AppText variant="overline" tone="muted">
                LOKASI BANTUAN
              </AppText>
              <AppText variant="bodyStrong" tone="primary" numberOfLines={2}>
                {locationSummary}
              </AppText>
              {landmark.trim() ? (
                <AppText variant="caption" tone="secondary" numberOfLines={2}>
                  {`Patokan: ${landmark.trim()}`}
                </AppText>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ubah lokasi bantuan"
              hitSlop={8}
              onPress={onBackToStep1}
              style={({ pressed }) => [styles.changeBtn, pressed && styles.pressed]}
            >
              <AppText variant="label" tone="brand">
                Ubah
              </AppText>
            </Pressable>
          </Surface>

          {/* Blok 2 — Jenis Layanan (Wajib) */}
          <View style={styles.section}>
            <View style={styles.sectionLabelRow}>
              <AppText variant="overline" tone="muted">
                JENIS LAYANAN
              </AppText>
              <AppText variant="caption" tone="danger">
                *
              </AppText>
            </View>
            <View style={styles.categoryGrid}>
              {TRIAGE_CATEGORIES.map((category) => {
                const active = category.key === categoryKey;
                const iconName: ServiceIconName =
                  SERVICE_CUSTOM_ICON[category.key] ?? 'montir';
                return (
                  <Pressable
                    key={category.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Layanan ${category.label}`}
                    onPress={() => onSelectCategory(category.key)}
                    style={({ pressed }) => [
                      styles.categoryTile,
                      active && styles.categoryTileActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <CustomIcon
                      name={iconName}
                      size={30}
                      badge="squircle"
                      badgeSize={46}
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
            {step2Submitted && validation.categoryError ? (
              <View style={styles.errorRow}>
                <Ionicons
                  name="alert-circle"
                  size={14}
                  color={theme.colors.statusDangerFg}
                />
                <AppText variant="caption" tone="danger" style={styles.flexCopy}>
                  {validation.categoryError}
                </AppText>
              </View>
            ) : null}
          </View>

          {/* Blok 3 — Kendaraan & Armada */}
          <View style={styles.section}>
            <View style={styles.sectionLabelRow}>
              <AppText variant="overline" tone="muted">
                KENDARAAN
              </AppText>
              <AppText variant="caption" tone="danger">
                *
              </AppText>
            </View>
            <InlineVehicleSection
              vehicles={vehicles}
              vehicleId={vehicleId}
              selectedVehicle={selectedVehicle}
              useInlineVehicle={useInlineVehicle}
              inlineVehicle={inlineVehicle}
              inlineVehicleErrors={validation.inlineVehicleErrors}
              vehicleError={validation.vehicleError}
              showErrors={step2Submitted}
              photoBusy={photoBusy}
              pickedInlinePhoto={pickedInlinePhoto}
              onSelectVehicle={onSelectVehicle}
              onSetUseInlineVehicle={onSetUseInlineVehicle}
              onUpdateInlineVehicle={onUpdateInlineVehicle}
              onAttachVehiclePhoto={onAttachVehiclePhoto}
              onPickInlinePhoto={onPickInlinePhoto}
              onRemoveInlinePhoto={onRemoveInlinePhoto}
            />
          </View>

          <View style={styles.section}>
            <AppText variant="overline" tone="muted">
              PILIHAN ARMADA & BIAYA PANGGIL
            </AppText>
            <TierSelectionList
              calloutTier={calloutTier}
              allowedTiers={allowedTiers}
              pricing={pricing}
              onSelectTier={onSelectTier}
            />
          </View>

          {/* Blok 4 — Keluhan & Gejala (Wajib) */}
          <View style={styles.section}>
            <View style={styles.sectionLabelRow}>
              <AppText variant="overline" tone="muted">
                KELUHAN & GEJALA
              </AppText>
              <AppText variant="caption" tone="danger">
                *
              </AppText>
            </View>
            <AppText variant="caption" tone="secondary">
              Pilih minimal 1 gejala umum atau tulis keluhanmu sendiri di bawah.
            </AppText>
            <View style={styles.chipsWrap}>
              {COMMON_SYMPTOM_CHIPS.map((chip) => {
                const selected = selectedSymptoms.includes(chip.key);
                return (
                  <Chip
                    key={chip.key}
                    label={chip.label}
                    selected={selected}
                    tone="info"
                    icon={selected ? 'checkmark-circle' : undefined}
                    onPress={() => onToggleSymptom(chip.key)}
                  />
                );
              })}
            </View>

            <TextField
              variant="filled"
              multiline
              label="Jelaskan keluhan kendaraan"
              value={issue}
              onChangeText={onChangeIssue}
              placeholder="Contoh: ban belakang bocor kena paku, atau tulis detail tambahan"
              hint="Pilih minimal 1 gejala di atas atau tulis keluhan minimal 5 karakter."
              error={validation.issueError}
              showError={step2Submitted}
            />

            <TextField
              variant="filled"
              multiline
              label="Catatan tambahan untuk montir (opsional)"
              value={notes}
              onChangeText={onChangeNotes}
              placeholder="Contoh: bawa dongkrak, posisi di sisi kanan portal"
            />
          </View>

          {/* Blok 5 — Nomor WhatsApp Aktif */}
          <View style={styles.section}>
            <AppText variant="overline" tone="muted">
              KONTAK
            </AppText>
            <TextField
              variant="filled"
              required
              label="Nomor WhatsApp aktif"
              leftIcon="logo-whatsapp"
              keyboardType="phone-pad"
              value={contactPhone}
              onChangeText={onChangePhone}
              placeholder="08xxxxxxxxxx"
              hint="Montir menghubungi nomor ini sebelum berangkat."
              error={validation.phoneError}
              showError={step2Submitted}
            />
          </View>

          {networkError ? (
            <Surface variant="outlined" padding="md" style={styles.networkBanner}>
              <Ionicons
                name="alert-circle"
                size={18}
                color={theme.colors.statusDangerFg}
              />
              <AppText variant="caption" tone="danger" style={styles.flexCopy}>
                {networkError}
              </AppText>
            </Surface>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <StickyFooter>
        <View style={styles.footerPriceRow}>
          <AppText variant="caption" tone="secondary">
            Biaya Panggil Pasti
          </AppText>
          <AppText variant="bodyStrong" tone="brand" tabular>
            {formatIDR(calloutAmount)}
          </AppText>
        </View>
        <Button
          label={`Tinjau & Panggil Montir · ${formatIDR(calloutAmount)}`}
          variant="primary"
          size="cta"
          shape="pill"
          trailingIcon="arrow-forward"
          loading={submitting}
          disabled={submitting}
          onPress={onOpenConfirm}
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
  flex: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.xl,
  },
  locationCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  locationIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  flexCopy: {
    flex: 1,
    gap: 2,
  },
  changeBtn: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    justifyContent: 'center' as const,
  },
  section: {
    gap: theme.spacing.sm,
  },
  sectionLabelRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xxs,
  },
  categoryGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    rowGap: theme.spacing.sm,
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
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1.5,
    borderColor: theme.colors.borderSubtle,
    gap: theme.spacing.xs,
  },
  categoryTileActive: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.actionPrimaryBg,
  },
  categoryLabel: {
    fontFamily: theme.fontFamily.semibold,
    lineHeight: 16,
  },
  chipsWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.sm,
  },
  errorRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  networkBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.statusDangerBg,
    borderColor: theme.colors.statusDangerBorder,
  },
  footerPriceRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: theme.spacing.xs,
  },
  pressed: {
    opacity: 0.76,
  },
});
