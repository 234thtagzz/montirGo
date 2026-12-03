import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View, useWindowDimensions } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CustomIcon } from '@/components/ui/custom-icon';
import {
  FloatingMapButton,
  FloatingMapControls,
  FloatingMapPill,
} from '@/components/ui/floating-map-controls';
import { Ionicons } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/state';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { ClientHomeMap } from '@/features/client/components/client-home-map';
import { syncMechanicPendingPayments } from '@/features/finance/service';
import { MechanicIncomingCard } from '@/features/mechanic/components/mechanic-incoming-card';
import { getMechanicProgressLabel } from '@/features/mechanic/constants';
import {
  acceptOrder,
  getEarningsSummary,
  getMechanicProfile,
  getMyProfileRow,
  listIncomingOrders,
  listMyOrders,
  setOnlineStatus,
  type IncomingOrder,
  type MyOrder,
} from '@/features/mechanic/service';
import { useMechanicAlerts } from '@/features/notifications/mechanic-alerts';
import { expireStaleAssignments } from '@/features/service-request/assignments';
import { getQuoteStatusMeta, getStatusMeta } from '@/features/service-request/status';
import { useRefreshOnForeground } from '@/hooks/use-foreground';
import { useSessionUser } from '@/hooks/use-session-user';
import { useNetworkStatus, useOnReconnect } from '@/lib/network';
import { createRealtimeChannel, subscribeWithResync } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

const OFFLINE_ACCEPT_MESSAGE =
  'Kamu sedang offline. Notifikasi request tetap masuk, tetapi mengambil request ' +
  'butuh koneksi internet. Sambungkan lalu coba lagi.';

export default function MechanicDashboardScreen() {
  const { user: sessionUser, loading: sessionLoading } = useSessionUser();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const { showToast } = useToast();
  const router = useRouter();
  const { unread } = useMechanicAlerts();
  const { isOffline } = useNetworkStatus();

  const [online, setOnline] = useState(false);
  const [verified, setVerified] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [todayNet, setTodayNet] = useState(0);
  const [todayJobs, setTodayJobs] = useState(0);
  const [activeOrders, setActiveOrders] = useState<MyOrder[]>([]);
  const [incomingOrders, setIncomingOrders] = useState<IncomingOrder[]>([]);
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [myLocation, setMyLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [bottomDeckHeight, setBottomDeckHeight] = useState(176);

  const [loading, setLoading] = useState(true);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const readPassiveGps = useCallback(async () => {
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (perm.status !== 'granted') return;
      const last = await Location.getLastKnownPositionAsync();
      if (last) {
        setMyLocation({ lat: last.coords.latitude, lng: last.coords.longitude });
      }
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setMyLocation({ lat: current.coords.latitude, lng: current.coords.longitude });
    } catch {
      // Abaikan jika GPS mati atau sedang lemah; peta tetap tampil aman.
    }
  }, []);

  const refreshMyLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showToast({
          tone: 'warning',
          title: 'Izin lokasi diperlukan',
          message: 'Aktifkan GPS di pengaturan untuk menampilkan posisimu.',
        });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setRecenterNonce((n) => n + 1);
    } catch {
      showToast({
        tone: 'warning',
        title: 'GPS belum merespons',
        message: 'Pastikan lokasi perangkat aktif dan coba lagi.',
      });
    }
  }, [showToast]);

  const load = useCallback(async () => {
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const [profileResult, identityResult, earningsResult, ordersResult, incomingResult] =
        await Promise.allSettled([
          getMechanicProfile(),
          getMyProfileRow(),
          getEarningsSummary(startOfDay.toISOString()),
          (async () => {
            await expireStaleAssignments();
            let orders = await listMyOrders(true);
            try {
              if (await syncMechanicPendingPayments(orders)) {
                orders = await listMyOrders(true);
              }
            } catch {
              // Tetap tampilkan order yang sudah terbaca.
            }
            return orders;
          })(),
          listIncomingOrders(),
        ]);

      if (profileResult.status === 'fulfilled') {
        setOnline(profileResult.value?.is_online ?? false);
        setVerified(profileResult.value?.is_verified ?? false);
      }
      if (identityResult.status === 'fulfilled') {
        setAvatarUrl(identityResult.value.avatar_url ?? null);
      }
      if (earningsResult.status === 'fulfilled') {
        setTodayNet(earningsResult.value.net);
        setTodayJobs(earningsResult.value.totalJobs);
      }
      if (ordersResult.status === 'fulfilled') {
        setActiveOrders(ordersResult.value);
      }
      if (incomingResult.status === 'fulfilled') {
        setIncomingOrders(incomingResult.value);
      }

      const failed = [
        profileResult,
        earningsResult,
        ordersResult,
        incomingResult,
      ].filter((result) => result.status === 'rejected').length;
      setError(failed === 4);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      void readPassiveGps();
    }, [load, readPassiveGps]),
  );

  useRefreshOnForeground(() => {
    void load();
  });

  // Muat ulang data begitu perangkat kembali online.
  useOnReconnect(() => {
    void load();
  });

  const userId = sessionUser?.id;
  useEffect(() => {
    if (!userId) return;
    const ch = createRealtimeChannel(`mechanic-dashboard-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_requests', filter: `mechanic_id=eq.${userId}` },
        () => void load(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mechanic_wallets', filter: `mechanic_id=eq.${userId}` },
        () => void load(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'withdrawals', filter: `mechanic_id=eq.${userId}` },
        () => void load(),
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => void load(),
      );
    subscribeWithResync(ch, () => void load());
    return () => {
      supabase.removeChannel(ch);
    };
  }, [userId, load]);

  const toggleOnline = async (value: boolean) => {
    if (togglingOnline) return;
    if (value && isOffline) {
      showToast({
        tone: 'warning',
        title: 'Sedang offline',
        message: 'Sambungkan internet dulu untuk masuk mode SIAGA menerima order.',
      });
      return;
    }
    setTogglingOnline(true);
    setOnline(value);
    if (value) {
      setSkippedIds([]);
    }
    try {
      await setOnlineStatus(value);
      showToast({
        tone: value ? 'success' : 'info',
        message: value ? 'Kamu sekarang SIAGA menerima order.' : 'Mode offline diaktifkan.',
      });
      if (value) {
        void readPassiveGps();
        void load();
      }
    } catch (e) {
      setOnline(!value);
      showToast({
        tone: 'danger',
        title: 'Gagal mengubah status',
        message: e instanceof Error ? e.message : 'Coba lagi beberapa saat lagi.',
      });
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleAcceptIncoming = async (orderId: string) => {
    if (isOffline) {
      showToast({
        tone: 'warning',
        title: 'Sedang offline',
        message: OFFLINE_ACCEPT_MESSAGE,
      });
      return;
    }
    if (acceptingId) return;
    setAcceptingId(orderId);
    try {
      await acceptOrder(orderId);
      setIncomingOrders((current) => current.filter((item) => item.id !== orderId));
      showToast({
        tone: 'success',
        title: 'Pengajuan terkirim',
        message: 'Menunggu konfirmasi client dalam 5 menit.',
      });
      router.push({
        pathname: '/(mechanic)/active-order/[id]',
        params: { id: orderId },
      });
      void load();
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Order mungkin sudah diambil montir lain.';
      showToast({
        tone: 'danger',
        title: 'Gagal mengajukan diri',
        message,
      });
      if (/diambil montir lain|tidak tersedia/i.test(message)) {
        setIncomingOrders((current) => current.filter((item) => item.id !== orderId));
      }
      void load();
    } finally {
      setAcceptingId(null);
    }
  };

  if (loading || sessionLoading) {
    return <MechanicHomeSkeleton />;
  }

  const name = sessionUser?.fullName || sessionUser?.email || 'Montir';
  const pendingAssignment =
    activeOrders.find((order) => order.status === 'mechanic_assigned') ?? null;
  const tripOrder =
    activeOrders.find((order) => order.status === 'on_the_way') ??
    activeOrders.find((order) => order.status === 'mechanic_accepted') ??
    null;
  const onsiteOrPaymentOrder =
    activeOrders.find((order) => order.status === 'arrived') ??
    activeOrders.find((order) => order.status === 'payment') ??
    null;
  const primaryActive =
    pendingAssignment ?? tripOrder ?? onsiteOrPaymentOrder ?? activeOrders[0] ?? null;

  const visibleIncoming = incomingOrders.find((item) => !skippedIds.includes(item.id)) ?? null;
  const mapBottomInset = Math.min(bottomDeckHeight + 24, Math.round(windowHeight * 0.55));

  return (
    <View style={styles.screen}>
      <ClientHomeMap
        location={myLocation}
        bottomInset={mapBottomInset}
        recenterNonce={recenterNonce}
      />

      <FloatingMapControls
        topLeft={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka profil montir"
            onPress={() => router.push('/(mechanic)/(tabs)/profile')}
            style={({ pressed }) => [
              styles.avatarBtn,
              theme.elevation.floating,
              pressed && styles.pressed,
            ]}
          >
            <Avatar name={name} uri={avatarUrl} size={40} />
            <View
              style={[
                styles.verifyDot,
                verified ? styles.verifyDotOk : styles.verifyDotWarn,
              ]}
            />
          </Pressable>
        }
        topCenter={
          <FloatingMapPill
            icon="wallet-outline"
            label={formatIDR(todayNet)}
            sublabel={`${todayJobs} job hari ini`}
            tabular
            trailingIcon="chevron-forward"
            accessibilityLabel={`Pendapatan bersih hari ini ${formatIDR(todayNet)}, ketuk untuk lihat rincian`}
            onPress={() => router.push('/(mechanic)/earnings')}
            style={styles.earningsPill}
          />
        }
        topRight={
          <FloatingMapButton
            icon="notifications-outline"
            badgeCount={unread}
            accessibilityLabel="Notifikasi"
            onPress={() => router.push('/(mechanic)/notifications')}
          />
        }
        bottomOffset={bottomDeckHeight + theme.spacing.sm}
        bottomRight={
          <View style={styles.bottomControls}>
            <FloatingMapButton
              icon="locate-outline"
              accessibilityLabel="Pusatkan ke lokasi saya"
              onPress={() => void refreshMyLocation()}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buka AI Asisten"
              onPress={() => router.push('/(mechanic)/ai-assistant')}
              style={({ pressed }) => [
                styles.aiFab,
                theme.elevation.floating,
                pressed && styles.pressed,
              ]}
            >
              <CustomIcon name="ai-assistant" size={22} />
              <AppText variant="label" tone="primary">
                AI Asisten
              </AppText>
            </Pressable>
          </View>
        }
      />

      <View
        pointerEvents="box-none"
        style={styles.bottomDeckWrap}
        onLayout={(e) => {
          const next = Math.round(e.nativeEvent.layout.height);
          if (next > 0 && Math.abs(next - bottomDeckHeight) > 2) {
            setBottomDeckHeight(next);
          }
        }}
      >
        {error ? (
          <Surface variant="elevated" padding="md" style={styles.deckCard}>
            <ErrorState onRetry={() => void load()} />
          </Surface>
        ) : primaryActive ? (
          <ActiveOrderDeckCard
            order={primaryActive}
            online={online}
            togglingOnline={togglingOnline}
            onToggleOnline={() => void toggleOnline(!online)}
            onOpen={() => {
              if (
                primaryActive.status === 'mechanic_accepted' ||
                primaryActive.status === 'on_the_way'
              ) {
                router.push({
                  pathname: '/(mechanic)/trip/[id]',
                  params: { id: primaryActive.id },
                });
                return;
              }
              router.push({
                pathname: '/(mechanic)/active-order/[id]',
                params: {
                  id: primaryActive.id,
                  ...(primaryActive.status === 'arrived' ? { focus: 'invoice' } : {}),
                },
              });
            }}
          />
        ) : online && visibleIncoming ? (
          <View style={styles.deckStack}>
            <MechanicIncomingCard
              order={visibleIncoming}
              totalCount={incomingOrders.length}
              accepting={acceptingId === visibleIncoming.id}
              offline={isOffline}
              onAccept={() => void handleAcceptIncoming(visibleIncoming.id)}
              onSkip={() => setSkippedIds((prev) => [...prev, visibleIncoming.id])}
              onOpenDetail={() => router.push(`/(mechanic)/request/${visibleIncoming.id}`)}
              onOpenAllRequests={() => router.push('/(mechanic)/(tabs)/requests')}
            />
            <Surface variant="elevated" padding="sm" style={styles.statusStrip}>
              <View style={styles.onlineDot} />
              <AppText variant="caption" tone="primary" style={styles.flexCopy}>
                SIAGA · Memantau request di sekitarmu
              </AppText>
              <Button
                label="Offline"
                variant="secondary"
                size="compact"
                shape="pill"
                loading={togglingOnline}
                onPress={() => void toggleOnline(false)}
              />
            </Surface>
          </View>
        ) : online ? (
          <View style={styles.deckStack}>
            {incomingOrders.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Lihat ${incomingOrders.length} request terbuka`}
                onPress={() => router.push('/(mechanic)/(tabs)/requests')}
                style={({ pressed }) => [
                  styles.availablePill,
                  theme.elevation.floating,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="flash" size={15} color={theme.colors.actionPrimaryFg} />
                <AppText variant="label" tone="inverse" tabular>
                  {incomingOrders.length} request tersedia · Lihat semua
                </AppText>
                <Ionicons name="chevron-forward" size={15} color={theme.colors.actionPrimaryFg} />
              </Pressable>
            ) : null}

            <Surface variant="elevated" padding="md" style={styles.idleCard}>
              <SearchingMagnifierBadge />
              <View style={styles.flexCopy}>
                <AppText variant="label" tone="primary">
                  Kamu sedang SIAGA
                </AppText>
                <AppText variant="caption" tone="secondary">
                  Mencari request di sekitarmu…
                </AppText>
              </View>
              <Button
                label="Offline"
                variant="secondary"
                size="compact"
                shape="pill"
                loading={togglingOnline}
                onPress={() => void toggleOnline(false)}
              />
            </Surface>
          </View>
        ) : (
          <View style={styles.offlineWrap}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mulai SIAGA menerima order"
              disabled={togglingOnline}
              onPress={() => void toggleOnline(true)}
              style={({ pressed }) => [
                styles.goButtonOuter,
                theme.elevation.floating,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.goButtonInner}>
                {togglingOnline ? (
                  <ActivityIndicator color={theme.colors.actionPrimaryFg} />
                ) : (
                  <AppText variant="title" tone="inverse" style={styles.goButtonLabel}>
                    SIAGA
                  </AppText>
                )}
              </View>
            </Pressable>

            <Surface variant="elevated" padding="md" style={styles.offlineCard}>
              <View style={styles.offlineDot} />
              <View style={styles.flexCopy}>
                <AppText variant="label" tone="primary">
                  Kamu sedang offline
                </AppText>
                <AppText variant="caption" tone="secondary">
                  Ketuk tombol SIAGA untuk mulai menerima request darurat.
                </AppText>
              </View>
            </Surface>
          </View>
        )}
      </View>
    </View>
  );
}

function ActiveOrderDeckCard({
  order,
  online,
  togglingOnline,
  onToggleOnline,
  onOpen,
}: {
  order: MyOrder;
  online: boolean;
  togglingOnline: boolean;
  onToggleOnline: () => void;
  onOpen: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const statusMeta = getStatusMeta(order.status);
  const quoteMeta = getQuoteStatusMeta(order.quote_status);
  const isArrived = order.status === 'arrived';

  const ctaLabel =
    order.status === 'mechanic_assigned'
      ? 'Pantau Konfirmasi Client'
      : order.status === 'mechanic_accepted' || order.status === 'on_the_way'
        ? 'Buka Peta Perjalanan'
        : isArrived && order.quote_status === 'draft'
          ? 'Susun & Kirim Estimasi'
          : isArrived && order.quote_status === 'approved'
            ? 'Kelola & Finalisasi Tagihan'
            : order.status === 'payment'
              ? 'Kelola Pembayaran'
              : 'Buka Detail Order';

  return (
    <Surface variant="elevated" padding="lg" style={styles.activeDeckCard}>
      <View style={styles.activeTopRow}>
        <Badge
          size="sm"
          tone={isArrived ? quoteMeta.tone : statusMeta.tone}
          icon={isArrived ? quoteMeta.icon : statusMeta.icon}
          label={isArrived ? quoteMeta.shortLabel : statusMeta.shortLabel}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={online ? 'Status SIAGA, ketuk untuk offline' : 'Status Offline, ketuk untuk siaga'}
          disabled={togglingOnline}
          onPress={onToggleOnline}
          style={({ pressed }) => [styles.miniStatusPill, pressed && styles.pressed]}
        >
          <View style={online ? styles.onlineDot : styles.offlineDotSmall} />
          <AppText variant="caption" tone={online ? 'success' : 'secondary'}>
            {online ? 'SIAGA' : 'Offline'}
          </AppText>
        </Pressable>
      </View>

      <View style={styles.activeCopy}>
        <AppText variant="title" numberOfLines={1}>
          {getMechanicProgressLabel(order.status, order.quote_status)}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={2}>
          {order.client_name ?? 'Client'} · {order.issue_description}
        </AppText>
      </View>

      <Button
        label={ctaLabel}
        variant="primary"
        size="cta"
        shape="pill"
        trailingIcon="arrow-forward"
        onPress={onOpen}
      />
    </Surface>
  );
}

/** Kaca pembesar berorbit halus untuk status SIAGA idle mencari request. */
function SearchingMagnifierBadge() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const reduceMotion = useReducedMotion();
  const angle = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      angle.set(0);
      return;
    }
    angle.set(0);
    angle.set(
      withRepeat(
        withTiming(Math.PI * 2, {
          duration: 1800,
          easing: Easing.linear,
        }),
        -1,
        false,
      ),
    );
  }, [angle, reduceMotion]);

  const orbitStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(angle.get()) * 3.2 },
      { translateY: Math.sin(angle.get()) * 3.2 },
    ],
  }));

  return (
    <View style={styles.searchingBadge}>
      <Animated.View style={orbitStyle}>
        <Ionicons name="search" size={18} color={theme.colors.textBrand} />
      </Animated.View>
    </View>
  );
}

function MechanicHomeSkeleton() {
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.skeletonScreen}>
      <View style={[styles.skeletonTopRow, { paddingTop: insets.top + theme.spacing.sm }]}>
        <Skeleton width={48} height={48} radius={24} />
        <Skeleton height={48} radius={999} style={styles.skeletonPill} />
        <Skeleton width={48} height={48} radius={24} />
      </View>
      <View style={styles.skeletonBottom}>
        <Skeleton width={78} height={78} radius={39} style={styles.skeletonCenter} />
        <Skeleton height={68} radius={20} />
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  avatarBtn: {
    width: theme.touchTarget.min,
    height: theme.touchTarget.min,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.floatingControlBg,
    borderWidth: 1,
    borderColor: theme.colors.floatingControlBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  verifyDot: {
    position: 'absolute' as const,
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: theme.colors.floatingControlBg,
  },
  verifyDotOk: {
    backgroundColor: theme.colors.statusSuccessFg,
  },
  verifyDotWarn: {
    backgroundColor: theme.colors.statusWarningFg,
  },
  earningsPill: {
    maxWidth: '100%' as const,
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
  bottomDeckWrap: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  deckCard: {
    borderRadius: theme.radii.xl,
  },
  deckStack: {
    gap: theme.spacing.sm,
  },
  statusStrip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.xl,
  },
  availablePill: {
    alignSelf: 'center' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    minHeight: 38,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.actionPrimaryBg,
  },
  idleCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
    borderRadius: theme.radii.xl,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
  },
  searchingBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  offlineWrap: {
    alignItems: 'center' as const,
    gap: theme.spacing.md,
  },
  goButtonOuter: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: theme.colors.brandBorderSubtle,
    padding: 5,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  goButtonInner: {
    width: '100%' as const,
    height: '100%' as const,
    borderRadius: 38,
    backgroundColor: theme.colors.actionPrimaryBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  goButtonLabel: {
    letterSpacing: 0.8,
  },
  offlineCard: {
    width: '100%' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    borderRadius: theme.radii.xl,
  },
  activeDeckCard: {
    gap: theme.spacing.sm,
    borderRadius: theme.radii.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.brandBorderSubtle,
  },
  activeTopRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  miniStatusPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    minHeight: 30,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
  activeCopy: {
    gap: theme.spacing.xxs,
  },
  onlineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: theme.colors.statusSuccessFg,
  },
  offlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.textMuted,
  },
  offlineDotSmall: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.textMuted,
  },
  flexCopy: {
    flex: 1,
    gap: 1,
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
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
  },
  skeletonPill: {
    flex: 1,
  },
  skeletonBottom: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  skeletonCenter: {
    alignSelf: 'center' as const,
  },
});
