import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Badge } from '@/components/ui/badge';
import { CustomIcon, type TierIconName } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { Money } from '@/components/ui/money';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Segmented, type SegmentedOption } from '@/components/ui/segmented';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { listMyRequests, type ClientOrder } from '@/features/client/service';
import { ComplaintBadge } from '@/features/complaints/components/complaint-badge';
import { listMyComplaintRequestIds } from '@/features/complaints/service';
import { getStatusMeta, isActiveStatus } from '@/features/service-request/status';
import { formatVehicleLabel } from '@/features/vehicles/constants';
import { useRefreshOnForeground } from '@/hooks/use-foreground';
import { useSessionUser } from '@/hooks/use-session-user';
import { createRealtimeChannel, subscribeWithResync } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatDayLabel, formatTime } from '@/utils/format';

type FilterKey = 'all' | 'active' | 'done' | 'cancelled';

interface DayGroup {
  key: string;
  label: string;
  orders: ClientOrder[];
}

function tierIconForOrder(order: ClientOrder): TierIconName {
  if (order.callout_fee_tier === 'derek') return 'tier-derek';
  if (order.callout_fee_tier === 'mobil' || order.vehicle_type === 'mobil') {
    return 'tier-mobil';
  }
  return 'tier-motor';
}

export default function MyRequestsScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { user } = useSessionUser();
  const router = useRouter();

  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [complaintIds, setComplaintIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<FilterKey>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrders(await listMyRequests());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    void listMyComplaintRequestIds()
      .then((ids) => setComplaintIds(new Set(ids)))
      .catch(() => setComplaintIds(new Set()));
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useRefreshOnForeground(load);

  useEffect(() => {
    if (!user?.id) return;
    const channel = createRealtimeChannel(`client-orders-${user.id}`).on(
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

  const activeCount = useMemo(
    () => orders.filter((order) => isActiveStatus(order.status)).length,
    [orders],
  );

  const filterOptions = useMemo<SegmentedOption<FilterKey>[]>(
    () => [
      { value: 'all', label: 'Semua' },
      {
        value: 'active',
        label: activeCount > 0 ? `Aktif (${activeCount})` : 'Aktif',
      },
      { value: 'done', label: 'Selesai' },
      { value: 'cancelled', label: 'Batal' },
    ],
    [activeCount],
  );

  const groups = useMemo<DayGroup[]>(() => {
    const visible = orders.filter((order) => {
      if (filter === 'active') return isActiveStatus(order.status);
      if (filter === 'done') return order.status === 'paid';
      if (filter === 'cancelled') return order.status === 'cancelled';
      return true;
    });

    const out: DayGroup[] = [];
    for (const order of visible) {
      const label = formatDayLabel(order.created_at);
      const last = out[out.length - 1];
      if (last && last.label === label) {
        last.orders.push(order);
      } else {
        out.push({ key: `grp-${label}-${order.id}`, label, orders: [order] });
      }
    }
    return out;
  }, [orders, filter]);

  const openReorder = (order: ClientOrder) => {
    router.push({
      pathname: '/(client)/request/new',
      params: {
        category: order.callout_fee_tier === 'derek' ? 'derek' : 'montir',
        tier: order.callout_fee_tier,
        ...(order.vehicle_id ? { vehicleId: order.vehicle_id } : {}),
      },
    });
  };

  const headerComponent = (
    <View style={styles.listHeader}>
      <Segmented
        options={filterOptions}
        value={filter}
        onChange={setFilter}
        style={styles.segmented}
      />
      {error ? <ErrorState onRetry={load} /> : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Pesanan"
        subtitle="Riwayat dan status bantuan montir"
        showBack={false}
      />

      {loading ? (
        <LoadingState message="Memuat pesanan..." />
      ) : (
        <FlatList
          data={error ? [] : groups}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={headerComponent}
          ListEmptyComponent={
            !error ? (
              <EmptyState
                icon="receipt-outline"
                message={
                  filter === 'all'
                    ? 'Belum ada pesanan'
                    : 'Tidak ada pesanan di filter ini'
                }
                hint="Permintaan bantuan montir akan tampil di sini."
                actionLabel={filter === 'all' ? 'Panggil Montir' : undefined}
                onPressAction={
                  filter === 'all'
                    ? () =>
                        router.push({
                          pathname: '/(client)/request/new',
                          params: { category: 'montir' },
                        })
                    : undefined
                }
              />
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={theme.colors.actionPrimaryAltBg}
              colors={[theme.colors.actionPrimaryAltBg]}
            />
          }
          renderItem={({ item: group }) => (
            <View style={styles.groupWrap}>
              <AppText variant="overline" tone="muted" style={styles.groupLabel}>
                {group.label}
              </AppText>
              <Surface variant="default" padding="none" style={styles.groupCard}>
                {group.orders.map((order, index) => (
                  <View key={order.id}>
                    <OrderListRow
                      order={order}
                      hasComplaint={complaintIds.has(order.id)}
                      onPress={() =>
                        router.push({
                          pathname: '/(client)/orders/[id]',
                          params: { id: order.id },
                        })
                      }
                      onReorder={() => openReorder(order)}
                    />
                    {index < group.orders.length - 1 ? <HairlineDivider insetLeft={68} /> : null}
                  </View>
                ))}
              </Surface>
            </View>
          )}
        />
      )}
    </View>
  );
}

function OrderListRow({
  order,
  onPress,
  onReorder,
  hasComplaint,
}: {
  order: ClientOrder;
  onPress: () => void;
  onReorder: () => void;
  hasComplaint?: boolean;
}) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const meta = getStatusMeta(order.status);
  const pendingConfirmation =
    order.status === 'mechanic_assigned' && Boolean(order.mechanic_id);
  const isCalloutOnly = order.quote_status === 'callout_only';
  const canReorder = order.status === 'paid';
  const vehicle = formatVehicleLabel(
    order.vehicle_type,
    order.vehicle_brand,
    order.vehicle_model,
  );
  const displayPrice = order.price_amount ?? order.callout_fee_amount;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pesanan ${meta.label}: ${order.issue_description}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <CustomIcon
        name={tierIconForOrder(order)}
        size={28}
        badge="squircle"
        badgeSize={42}
        badgeTone="subtle"
      />

      <View style={styles.rowCenter}>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {order.issue_description}
        </AppText>

        <AppText variant="caption" tone="secondary" numberOfLines={1} style={theme.tabularNums}>
          {vehicle || 'Kendaraan'} · {formatTime(order.created_at)}
        </AppText>

        {hasComplaint || isCalloutOnly || pendingConfirmation ? (
          <View style={styles.metaBadges}>
            {pendingConfirmation ? (
              <Badge
                label="Perlu konfirmasi"
                tone="warning"
                icon="time-outline"
                size="sm"
              />
            ) : null}
            {hasComplaint ? <ComplaintBadge /> : null}
            {isCalloutOnly ? (
              <Badge label="Biaya panggil" tone="neutral" size="sm" />
            ) : null}
          </View>
        ) : null}

        {canReorder ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Panggil lagi dengan kendaraan dan armada yang sama"
            onPress={(event) => {
              event.stopPropagation();
              onReorder();
            }}
            style={({ pressed }) => [styles.reorderBtn, pressed && styles.pressed]}
          >
            <Ionicons name="refresh" size={13} color={theme.colors.textBrand} />
            <AppText variant="caption" tone="brand" style={styles.reorderText}>
              Panggil Lagi
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.rowRight}>
        {displayPrice > 0 ? (
          <Money value={displayPrice} size="sm" color={theme.colors.textPrimary} />
        ) : null}
        <Badge label={meta.shortLabel} tone={meta.tone} size="sm" />
      </View>
    </Pressable>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  content: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.xxxl,
  },
  listHeader: {
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.sm,
  },
  segmented: {
    marginBottom: theme.spacing.xs,
  },
  groupWrap: {
    marginTop: theme.spacing.md,
  },
  groupLabel: {
    marginBottom: theme.spacing.sm,
    textTransform: 'uppercase' as const,
  },
  groupCard: {
    overflow: 'hidden' as const,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    minHeight: theme.touchTarget.min,
  },
  rowCenter: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  rowRight: {
    alignItems: 'flex-end' as const,
    gap: theme.spacing.xs,
  },
  metaBadges: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.xs,
    marginTop: 2,
  },
  reorderBtn: {
    alignSelf: 'flex-start' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    marginTop: theme.spacing.xs,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 5,
  },
  reorderText: {
    fontFamily: theme.fontFamily.semibold,
  },
  pressed: {
    opacity: 0.72,
  },
});
