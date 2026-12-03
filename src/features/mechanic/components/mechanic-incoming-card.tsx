import { Pressable, View } from 'react-native';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import type { IncomingOrder } from '@/features/mechanic/service';
import { getRiskMeta } from '@/features/service-request/ai';
import { formatVehicleLabel } from '@/features/vehicles/constants';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export interface MechanicIncomingCardProps {
  order: IncomingOrder;
  totalCount: number;
  accepting: boolean;
  /** true saat perangkat offline — tombol terima dinonaktifkan. */
  offline?: boolean;
  onAccept: () => void;
  onSkip: () => void;
  onOpenDetail: () => void;
  onOpenAllRequests: () => void;
}

/**
 * Floating Incoming Job Card mode Hybrid untuk Beranda Montir:
 * satu lirikan langsung terlihat kategori/kendaraan, jarak, risiko AI, keluhan,
 * CTA 56px `Ajukan Diri`, tombol `Lewati`, `Detail`, dan badge `Lihat semua (N)` ke tab Request.
 */
export function MechanicIncomingCard({
  order,
  totalCount,
  accepting,
  offline = false,
  onAccept,
  onSkip,
  onOpenDetail,
  onOpenAllRequests,
}: MechanicIncomingCardProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const vehicle = formatVehicleLabel(
    order.vehicle_type,
    order.vehicle_brand,
    order.vehicle_model,
  );
  const riskMeta = order.ai_risk_level ? getRiskMeta(order.ai_risk_level) : null;
  const distanceLabel =
    order.distance_km != null ? `± ${order.distance_km.toFixed(1).replace('.', ',')} km` : null;

  return (
    <Surface variant="elevated" padding="lg" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badgesLeft}>
          <Badge
            label={distanceLabel ?? 'Order masuk'}
            tone={distanceLabel ? 'info' : 'warning'}
            icon={distanceLabel ? 'navigate-outline' : 'flash-outline'}
            size="sm"
          />
          {riskMeta ? (
            <Badge
              label={`AI ${riskMeta.label}`}
              tone={riskMeta.tone}
              icon="sparkles-outline"
              size="sm"
            />
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Lihat semua ${totalCount} request di tab Request`}
          onPress={onOpenAllRequests}
          style={({ pressed }) => [styles.allBadge, pressed && styles.pressed]}
        >
          <AppText variant="caption" tone="brand" tabular style={styles.allBadgeLabel}>
            Lihat semua ({totalCount})
          </AppText>
          <Ionicons name="chevron-forward" size={13} color={theme.colors.textBrand} />
        </Pressable>
      </View>

      <View style={styles.bodyCopy}>
        <AppText variant="title" numberOfLines={2}>
          {order.issue_description}
        </AppText>

        <View style={styles.metaList}>
          {vehicle ? (
            <View style={styles.metaRow}>
              <Ionicons name="car-outline" size={14} color={theme.colors.textSecondary} />
              <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.flexCopy}>
                {vehicle}
              </AppText>
            </View>
          ) : null}
          {order.address_area ? (
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={14} color={theme.colors.textSecondary} />
              <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.flexCopy}>
                {order.address_area}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      <HairlineDivider />

      <View style={styles.actions}>
        <Button
          label={offline ? 'Butuh Internet' : 'Ajukan Diri'}
          variant="primary"
          size="cta"
          shape="pill"
          trailingIcon={offline ? 'cloud-offline-outline' : 'arrow-forward'}
          loading={accepting}
          disabled={offline}
          onPress={onAccept}
        />
        <View style={styles.secondaryRow}>
          <Button
            label="Lewati"
            variant="secondary"
            size="compact"
            shape="pill"
            icon="play-skip-forward-outline"
            disabled={accepting}
            onPress={onSkip}
            style={styles.halfBtn}
          />
          <Button
            label="Lihat Detail"
            variant="ghost"
            size="compact"
            shape="pill"
            icon="document-text-outline"
            disabled={accepting}
            onPress={onOpenDetail}
            style={styles.halfBtn}
          />
        </View>
      </View>
    </Surface>
  );
}

const createStyles = (theme: AppTheme) => ({
  card: {
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
  },
  topRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.xs,
  },
  badgesLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    flexWrap: 'wrap' as const,
    flexShrink: 1,
  },
  allBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xxs,
    minHeight: 30,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.brandSurfaceSubtle,
  },
  allBadgeLabel: {
    fontFamily: theme.fontFamily.semibold,
  },
  bodyCopy: {
    gap: theme.spacing.xs,
  },
  metaList: {
    gap: theme.spacing.xxs,
  },
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  flexCopy: {
    flex: 1,
  },
  actions: {
    gap: theme.spacing.xs,
  },
  secondaryRow: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
