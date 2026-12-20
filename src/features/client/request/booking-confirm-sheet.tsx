import { View } from 'react-native';
import { Badge } from '@/components/ui/badge';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Ionicons, type IconName } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import {
  getSymptomLabels,
  type InlineVehicleDraft,
} from '@/features/client/request/booking-logic';
import { getTierOption } from '@/features/client/request/tier-selection-list';
import type { CalloutFeeTier, ClientVehicle } from '@/features/client/service';
import type { ServiceCategory } from '@/features/service-request/categories';
import { getVehicleTypeMeta } from '@/features/vehicles/constants';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

export interface BookingConfirmSheetProps {
  visible: boolean;
  submitting: boolean;
  address: string;
  landmark: string;
  coords: { lat: number; lng: number } | null;
  category: ServiceCategory | null;
  selectedSymptoms: string[];
  issue: string;
  notes: string;
  contactPhone: string;
  useInlineVehicle: boolean;
  selectedVehicle: ClientVehicle | null;
  inlineVehicle: InlineVehicleDraft;
  calloutTier: CalloutFeeTier;
  calloutAmount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

function SummaryRow({
  icon,
  label,
  value,
  subValue,
  badgeLabel,
}: {
  icon: IconName;
  label: string;
  value: string;
  subValue?: string | null;
  badgeLabel?: string;
}) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.summaryRow}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={17} color={theme.colors.textBrand} />
      </View>
      <View style={styles.rowCopy}>
        <View style={styles.rowHeader}>
          <AppText variant="caption" tone="muted">
            {label}
          </AppText>
          {badgeLabel ? <Badge label={badgeLabel} tone="info" size="sm" /> : null}
        </View>
        <AppText variant="bodyStrong" tone="primary">
          {value}
        </AppText>
        {subValue ? (
          <AppText variant="caption" tone="secondary">
            {subValue}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Popup konfirmasi ringkasan 1x sebelum permintaan benar-benar dikirim ke montir.
 */
export function BookingConfirmSheet({
  visible,
  submitting,
  address,
  landmark,
  coords,
  category,
  selectedSymptoms,
  issue,
  notes,
  contactPhone,
  useInlineVehicle,
  selectedVehicle,
  inlineVehicle,
  calloutTier,
  calloutAmount,
  onCancel,
  onConfirm,
}: BookingConfirmSheetProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const tierMeta = getTierOption(calloutTier);
  const symptomLabels = getSymptomLabels(selectedSymptoms);

  const locationValue =
    address.trim() ||
    (coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : '-');
  const locationSub = landmark.trim() ? `Patokan: ${landmark.trim()}` : null;

  const vehicleValue = useInlineVehicle
    ? `${inlineVehicle.brand.trim()} ${inlineVehicle.model.trim()}`.trim()
    : selectedVehicle
      ? `${selectedVehicle.brand} ${selectedVehicle.model}`
      : '-';
  const vehicleSub = useInlineVehicle
    ? `${getVehicleTypeMeta(inlineVehicle.type).label} · ${inlineVehicle.licensePlate.trim().toUpperCase()}${
        inlineVehicle.year.trim() ? ` · ${inlineVehicle.year.trim()}` : ''
      }`
    : selectedVehicle
      ? `${getVehicleTypeMeta(selectedVehicle.type).label} · ${selectedVehicle.license_plate}${
          selectedVehicle.year ? ` · ${selectedVehicle.year}` : ''
        }`
      : null;

  const complaintParts = [
    symptomLabels.length > 0 ? `Gejala: ${symptomLabels.join(', ')}` : null,
    issue.trim() ? issue.trim() : null,
    notes.trim() ? `Catatan: ${notes.trim()}` : null,
  ].filter((part): part is string => Boolean(part));

  return (
    <BottomSheet
      visible={visible}
      dismissible={!submitting}
      scrollable
      onClose={onCancel}
      title="Konfirmasi Permintaan"
      subtitle="Periksa kembali detail pesanan sebelum memanggil montir."
      footer={
        <View style={styles.footerRow}>
          <Button
            label="Ubah Lagi"
            variant="secondary"
            size="md"
            shape="pill"
            disabled={submitting}
            onPress={onCancel}
            style={styles.flexBtn}
          />
          <Button
            label="Ya, Panggil Montir"
            variant="primary"
            size="md"
            shape="pill"
            loading={submitting}
            onPress={onConfirm}
            style={styles.confirmBtn}
          />
        </View>
      }
    >
      <Surface variant="subtle" padding="md" style={styles.card}>
        <SummaryRow
          icon="location-outline"
          label="Lokasi & Patokan"
          value={locationValue}
          subValue={locationSub}
        />
        <HairlineDivider />
        <SummaryRow
          icon={
            (useInlineVehicle ? inlineVehicle.type : selectedVehicle?.type) === 'mobil'
              ? 'car-outline'
              : 'bicycle-outline'
          }
          label="Kendaraan"
          value={vehicleValue}
          subValue={vehicleSub}
          badgeLabel={useInlineVehicle ? 'Baru · ke Garasi' : undefined}
        />
        <HairlineDivider />
        <SummaryRow
          icon="construct-outline"
          label="Layanan & Keluhan"
          value={category?.label ?? '-'}
          subValue={complaintParts.join('\n') || null}
        />
        <HairlineDivider />
        <SummaryRow
          icon="logo-whatsapp"
          label="Nomor WhatsApp Aktif"
          value={contactPhone.trim() || '-'}
        />
      </Surface>

      <Surface variant="outlined" padding="md" style={styles.priceCard}>
        <View style={styles.priceHeader}>
          <View style={styles.priceTitleWrap}>
            <AppText variant="label" tone="primary">
              Biaya Panggil Pasti
            </AppText>
            <AppText variant="caption" tone="secondary">
              {tierMeta.title}
            </AppText>
          </View>
          <AppText variant="h2" tone="brand" tabular>
            {formatIDR(calloutAmount)}
          </AppText>
        </View>
        <View style={styles.priceNote}>
          <Ionicons
            name="shield-checkmark-outline"
            size={15}
            color={theme.colors.textBrand}
          />
          <AppText variant="caption" tone="secondary" style={styles.flexCopy}>
            Biaya perbaikan/suku cadang wajib kamu setujui dulu di lokasi.
          </AppText>
        </View>
      </Surface>
    </BottomSheet>
  );
}

const createStyles = (theme: AppTheme) => ({
  card: {
    gap: theme.spacing.md,
  },
  summaryRow: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.sm,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 2,
  },
  rowCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  rowHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.xs,
  },
  priceCard: {
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.brandBorderSubtle,
    marginTop: theme.spacing.xs,
  },
  priceHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  priceTitleWrap: {
    gap: theme.spacing.xxs,
  },
  priceNote: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  footerRow: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  flexBtn: {
    flex: 0.85,
  },
  confirmBtn: {
    flex: 1.35,
  },
  flexCopy: {
    flex: 1,
  },
});
