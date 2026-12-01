import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/avatar';
import { CustomIcon } from '@/components/ui/custom-icon';
import { DraggableSheet, type SnapPoint } from '@/components/ui/draggable-sheet';
import {
  FloatingMapButton,
  FloatingMapControls,
  FloatingMapPill,
} from '@/components/ui/floating-map-controls';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider, ListRow } from '@/components/ui/list-row';
import { SectionHeader } from '@/components/ui/section-header';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/state';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { ClientHomeMap } from '@/features/client/components/client-home-map';
import { NearbyMechanics } from '@/features/client/components/nearby-mechanics';
import { ServiceGrid } from '@/features/client/components/service-grid';
import { VehicleStrip } from '@/features/client/components/vehicle-strip';
import {
  getPrewarmedClientData,
  prewarmClientHome,
  refreshClientLocation,
  setPrewarmedVehicles,
} from '@/features/client/prewarm';
import {
  getUnreadNotificationCount,
  listMyRequests,
  listMyVehicles,
  listOnlineMechanics,
  type ClientOrder,
  type ClientVehicle,
  type NearbyMechanic,
} from '@/features/client/service';
import { expireStaleAssignments } from '@/features/service-request/assignments';
import { TRIAGE_CATEGORIES, type ServiceCategory } from '@/features/service-request/categories';
import { getProgressLabel, isActiveStatus } from '@/features/service-request/status';
import { formatVehicleLabel } from '@/features/vehicles/constants';
import { useRefreshOnForeground } from '@/hooks/use-foreground';
import { useSessionUser } from '@/hooks/use-session-user';
import { createRealtimeChannel, subscribeWithResync } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const HOME_SNAP_POINTS: readonly SnapPoint[] = ['46%', '76%'];
const DEFAULT_SNAP_PCT = 0.46;
const EXPANDED_SNAP_PCT = 0.76;

export default function ClientHomeScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const { user, loading: sessionLoading } = useSessionUser();
  const { showToast } = useToast();
  const router = useRouter();

  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [vehicles, setVehicles] = useState<ClientVehicle[]>([]);
  const [mechanics, setMechanics] = useState<NearbyMechanic[]>([]);
  const [unread, setUnread] = useState(0);
  const [prewarm, setPrewarm] = useState(() => getPrewarmedClientData());
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState(false);
  const [partialError, setPartialError] = useState(false);
  const [snapIndex, setSnapIndex] = useState(0);
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [locating, setLocating] = useState(false);

  const openOrder = useCallback(
    (order: ClientOrder) => {
      router.push(
        order.status === 'on_the_way'
          ? { pathname: '/(client)/tracking/[id]', params: { id: order.id } }
          : { pathname: '/(client)/orders/[id]', params: { id: order.id } },
      );
    },
    [router],
  );

  const openCategory = useCallback(
    (category: ServiceCategory) => {
      if (category.route === 'vehicles') {
        router.push('/(client)/(tabs)/my-vehicles');
        return;
      }
      if (category.route === 'services') {
        router.push('/(client)/services');
        return;
      }
      router.push({
        pathname: '/(client)/request/new',
        params: { category: category.key },
      });
    },
    [router],
  );

  const load = useCallback(async () => {
    try {
      await expireStaleAssignments();
      const [prewarmed, results] = await Promise.all([
        prewarmClientHome(),
        Promise.allSettled([
          listMyRequests(20),
          listMyVehicles(),
          listOnlineMechanics(10),
          getUnreadNotificationCount(),
        ]),
      ]);

      setPrewarm(prewarmed);
      const [orderResult, vehicleResult, mechanicResult, notificationResult] = results;

      if (orderResult.status === 'fulfilled') setOrders(orderResult.value);
      if (vehicleResult.status === 'fulfilled') {
        setVehicles(vehicleResult.value);
        setPrewarmedVehicles(vehicleResult.value);
      }
      if (mechanicResult.status === 'fulfilled') setMechanics(mechanicResult.value);
      if (notificationResult.status === 'fulfilled') setUnread(notificationResult.value);

      const failed = results.filter((result) => result.status === 'rejected').length;
      setFatalError(failed === results.length);
      setPartialError(failed > 0 && failed < results.length);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useRefreshOnForeground(load);

  useEffect(() => {
    if (!user?.id) return;
    const channel = createRealtimeChannel(`client-home-${user.id}`).on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'service_requests',
        filter: `client_id=eq.${user.id}`,
      },
      () => {
        void load();
      },
    );
    subscribeWithResync(channel, () => void load());
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, load]);

  const handleRefreshLocation = useCallback(async () => {
    if (locating) return;
    setLocating(true);
    try {
      const updated = await refreshClientLocation({ requestPermission: true });
      setPrewarm(updated);
      setRecenterNonce((n) => n + 1);
      if (updated.permissionStatus === 'denied') {
        showToast({
          tone: 'warning',
          title: 'Izin lokasi diperlukan',
          message: 'Aktifkan akses GPS di pengaturan atau isi alamat manual saat memesan.',
        });
      }
    } finally {
      setLocating(false);
    }
  }, [locating, showToast]);

  const activeOrders = orders.filter((order) => isActiveStatus(order.status));
  const pendingAssignment =
    orders.find(
      (order) => order.status === 'mechanic_assigned' && Boolean(order.mechanic_id),
    ) ?? null;
  const featuredOrder = pendingAssignment ?? activeOrders[0] ?? null;

  const defaultSheetHeight = Math.round(windowHeight * DEFAULT_SNAP_PCT);
  const expandedSheetHeight = Math.round(windowHeight * EXPANDED_SNAP_PCT);
  const activeMapInset = snapIndex === 1 ? expandedSheetHeight : defaultSheetHeight;

  const hasGps = Boolean(prewarm.location);
  const locationLabel = prewarm.location?.address
    ? prewarm.location.address
    : prewarm.location
      ? `${prewarm.location.lat.toFixed(4)}, ${prewarm.location.lng.toFixed(4)}`
      : 'GPS belum aktif';

  if (sessionLoading || loading) {
    return <HomeMapSkeleton defaultSheetHeight={defaultSheetHeight} />;
  }

  return (
    <View style={styles.screen}>
      <ClientHomeMap
        location={
          prewarm.location
            ? { lat: prewarm.location.lat, lng: prewarm.location.lng }
            : null
        }
        bottomInset={activeMapInset}
        recenterNonce={recenterNonce}
      />

      <FloatingMapControls
        bottomOffset={defaultSheetHeight + theme.spacing.md}
        topCenter={
          <View style={styles.topStack}>
            {hasGps ? (
              <FloatingMapPill
                icon={locating ? 'sync-outline' : 'location'}
                label={locationLabel}
                trailingIcon="locate-outline"
                accessibilityLabel={`Lokasi GPS aktif: ${locationLabel}. Ketuk untuk pusatkan peta.`}
                onPress={() => void handleRefreshLocation()}
                style={styles.locationPill}
              />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="GPS belum aktif, ketuk untuk mengaktifkan"
                onPress={() => void handleRefreshLocation()}
                style={({ pressed }) => [
                  styles.warningPill,
                  theme.elevation.floating,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={locating ? 'sync-outline' : 'warning-outline'}
                  size={17}
                  color={theme.colors.statusWarningFg}
                />
                <AppText
                  variant="caption"
                  tone="warning"
                  numberOfLines={1}
                  style={styles.warningPillText}
                >
                  GPS belum aktif · Ketuk untuk aktifkan
                </AppText>
              </Pressable>
            )}

            {mechanics.length > 0 ? (
              <View style={[styles.mechanicCountPill, theme.elevation.floating]}>
                <View style={styles.onlineDot} />
                <AppText variant="caption" tone="primary" tabular>
                  {mechanics.length} montir siaga di sekitar
                </AppText>
              </View>
            ) : null}
          </View>
        }
        topRight={
          <FloatingMapButton
            icon="notifications-outline"
            badgeCount={unread}
            accessibilityLabel="Notifikasi"
            onPress={() => router.push('/(client)/notifications')}
          />
        }
        bottomRight={
          snapIndex === 0 ? (
            <View style={styles.bottomControls}>
              <FloatingMapButton
                icon="locate-outline"
                accessibilityLabel="Pusatkan ke lokasi saya"
                onPress={() => void handleRefreshLocation()}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Buka Tanya AI"
                onPress={() => router.push('/(client)/ai-assistant')}
                style={({ pressed }) => [
                  styles.aiFab,
                  theme.elevation.floating,
                  pressed && styles.pressed,
                ]}
              >
                <CustomIcon name="ai-assistant" size={24} />
                <AppText variant="label" tone="primary">
                  Tanya AI
                </AppText>
              </Pressable>
            </View>
          ) : null
        }
      />

      <DraggableSheet
        snapPoints={HOME_SNAP_POINTS}
        initialSnapIndex={0}
        onSnapChange={setSnapIndex}
        accessibilityLabel="Panel layanan utama MontirGo"
      >
        <View style={styles.sheetBody}>
          {featuredOrder ? (
            <ActiveOrderCompactBar
              order={featuredOrder}
              onPress={() => openOrder(featuredOrder)}
            />
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kendaraan bermasalah? Panggil montir"
            onPress={() =>
              router.push({
                pathname: '/(client)/request/new',
                params: { category: 'montir' },
              })
            }
            style={({ pressed }) => [styles.actionBar, pressed && styles.actionBarPressed]}
          >
            <View style={styles.actionSearchIcon}>
              <Ionicons name="search-outline" size={20} color={theme.colors.textPrimary} />
            </View>
            <AppText variant="bodyStrong" tone="primary" style={styles.flexCopy} numberOfLines={1}>
              Kendaraan bermasalah?
            </AppText>
            <View style={styles.actionPill}>
              <AppText variant="caption" tone="inverse" style={styles.actionPillLabel}>
                Panggil
              </AppText>
              <Ionicons name="arrow-forward" size={14} color={theme.colors.actionPrimaryFg} />
            </View>
          </Pressable>

          <ServiceGrid categories={TRIAGE_CATEGORIES} onPressCategory={openCategory} />

          {fatalError ? (
            <View style={styles.errorWrap}>
              <ErrorState onRetry={() => void load()} />
            </View>
          ) : (
            <View style={styles.expandedSections}>
              {partialError ? (
                <View style={styles.partialBanner}>
                  <Ionicons
                    name="information-circle-outline"
                    size={16}
                    color={theme.colors.statusWarningFg}
                  />
                  <AppText variant="caption" tone="warning" style={styles.flexCopy}>
                    Sebagian data gagal dimuat. Ketuk layanan untuk tetap memesan.
                  </AppText>
                </View>
              ) : null}

              <HairlineDivider style={styles.sectionDivider} />

              <SectionHeader
                eyebrow="GARASI"
                title="Kendaraan saya"
                actionLabel="Kelola"
                onPressAction={() => router.push('/(client)/(tabs)/my-vehicles')}
              />
              <VehicleStrip
                vehicles={vehicles}
                onPressVehicle={(vehicle) =>
                  router.push({
                    pathname: '/(client)/request/new',
                    params: { category: 'montir', vehicleId: vehicle.id },
                  })
                }
                onPressAdd={() => router.push('/(client)/vehicles/new')}
                onPressManage={() => router.push('/(client)/(tabs)/my-vehicles')}
              />

              <SectionHeader eyebrow="DI SEKITAR" title="Montir siaga terdekat" />
              <NearbyMechanics mechanics={mechanics} />

              <HairlineDivider style={styles.sectionDivider} />

              <ListRow
                icon="grid-outline"
                title="Semua layanan"
                subtitle="Lihat daftar lengkap bantuan darurat & perawatan"
                onPress={() => router.push('/(client)/services')}
              />
            </View>
          )}
        </View>
      </DraggableSheet>
    </View>
  );
}

function ActiveOrderCompactBar({
  order,
  onPress,
}: {
  order: ClientOrder;
  onPress: () => void;
}) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const hasMechanic = Boolean(order.mechanic_id);
  const pendingConfirmation = order.status === 'mechanic_assigned' && hasMechanic;
  const pendingQuoteApproval =
    order.status === 'arrived' && order.quote_status === 'pending_approval';
  const needsAttention = pendingConfirmation || pendingQuoteApproval;

  const title = pendingConfirmation
    ? 'Montir menunggu konfirmasimu'
    : pendingQuoteApproval
      ? 'Estimasi biaya menunggu persetujuan'
      : getProgressLabel(order.status);

  const vehicle = formatVehicleLabel(
    order.vehicle_type,
    order.vehicle_brand,
    order.vehicle_model,
  );
  const subtitle = hasMechanic
    ? `${order.mechanic_name ?? 'Montir MontirGo'}${vehicle ? ` · ${vehicle}` : ''}`
    : vehicle || order.issue_description;

  const ctaLabel = pendingConfirmation
    ? 'Konfirmasi'
    : pendingQuoteApproval
      ? 'Tinjau'
      : order.status === 'on_the_way'
        ? 'Lacak'
        : 'Detail';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pesanan aktif: ${title}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.activeBar,
        needsAttention ? styles.activeBarWarning : styles.activeBarBrand,
        pressed && styles.pressed,
      ]}
    >
      {hasMechanic ? (
        <Avatar name={order.mechanic_name ?? 'Montir'} uri={order.mechanic_avatar} size={36} />
      ) : (
        <View style={styles.activeSearchingIcon}>
          <ActivityIndicator size="small" color={theme.colors.textBrand} />
        </View>
      )}

      <View style={styles.flexCopy}>
        <AppText variant="label" tone={needsAttention ? 'warning' : 'primary'} numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>

      <View style={styles.activeCtaPill}>
        <AppText variant="caption" tone="inverse" style={styles.actionPillLabel}>
          {ctaLabel}
        </AppText>
        <Ionicons name="arrow-forward" size={13} color={theme.colors.actionPrimaryFg} />
      </View>
    </Pressable>
  );
}

function HomeMapSkeleton({ defaultSheetHeight }: { defaultSheetHeight: number }) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.skeletonScreen}>
      <View style={[styles.skeletonTopRow, { paddingTop: insets.top + theme.spacing.sm }]}>
        <View style={styles.skeletonTopSpacer} />
        <Skeleton width={210} height={46} radius={999} />
        <Skeleton width={48} height={48} radius={24} />
      </View>

      <View style={[styles.skeletonSheet, { height: defaultSheetHeight }]}>
        <Skeleton width={40} height={4} radius={2} style={styles.skeletonGrabber} />
        <Skeleton height={54} radius={20} />
        <View style={styles.skeletonGrid}>
          {Array.from({ length: 6 }).map((_, index) => (
            <View key={index} style={styles.skeletonTile}>
              <Skeleton width={56} height={56} radius={16} />
              <Skeleton width={58} height={12} radius={6} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  topStack: {
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    maxWidth: '100%' as const,
  },
  locationPill: {
    maxWidth: '100%' as const,
  },
  warningPill: {
    minHeight: theme.touchTarget.min,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.statusWarningBg,
    borderWidth: 1,
    borderColor: theme.colors.statusWarningBorder,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    maxWidth: '100%' as const,
  },
  warningPillText: {
    fontFamily: theme.fontFamily.semibold,
    flexShrink: 1,
  },
  mechanicCountPill: {
    minHeight: 28,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.floatingControlBg,
    borderWidth: 1,
    borderColor: theme.colors.floatingControlBorder,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.statusSuccessFg,
  },
  bottomControls: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  aiFab: {
    minHeight: theme.touchTarget.min,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.floatingControlBg,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  sheetBody: {
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  activeBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: 62,
    borderRadius: theme.radii.lg,
    borderCurve: theme.components.card.borderCurve,
    borderWidth: 1,
  },
  activeBarBrand: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.brandBorderSubtle,
  },
  activeBarWarning: {
    backgroundColor: theme.colors.statusWarningBg,
    borderColor: theme.colors.statusWarningBorder,
  },
  activeSearchingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.bgSurface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  activeCtaPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    minHeight: 34,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.actionPrimaryBg,
  },
  actionBar: {
    minHeight: 54,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    borderRadius: theme.radii.xl,
    borderCurve: theme.components.card.borderCurve,
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.sm,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  actionBarPressed: {
    opacity: 0.85,
  },
  actionSearchIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.bgSurface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  actionPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.actionPrimaryBg,
    paddingHorizontal: theme.spacing.md,
    minHeight: 36,
    borderRadius: theme.radii.pill,
  },
  actionPillLabel: {
    fontFamily: theme.fontFamily.bold,
  },
  flexCopy: {
    flex: 1,
    gap: 1,
  },
  errorWrap: {
    paddingVertical: theme.spacing.md,
  },
  expandedSections: {
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  partialBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.statusWarningBg,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  sectionDivider: {
    marginTop: theme.spacing.md,
  },
  pressed: {
    opacity: 0.78,
  },
  skeletonScreen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
    justifyContent: 'space-between' as const,
  },
  skeletonTopRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: theme.spacing.lg,
  },
  skeletonTopSpacer: {
    width: 48,
  },
  skeletonSheet: {
    backgroundColor: theme.colors.bgSurface,
    borderTopLeftRadius: theme.components.sheet.radius,
    borderTopRightRadius: theme.components.sheet.radius,
    borderCurve: theme.components.sheet.borderCurve,
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.sm,
    gap: theme.spacing.lg,
  },
  skeletonGrabber: {
    alignSelf: 'center' as const,
  },
  skeletonGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    rowGap: theme.spacing.md,
  },
  skeletonTile: {
    width: '31.5%' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
});
