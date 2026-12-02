import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Segmented, type SegmentedOption } from '@/components/ui/segmented';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { getActivityMeta } from '@/features/mechanic/constants';
import {
  listMyActivity,
  listOrderInvoiceItems,
  type ActivityItem,
  type OrderInvoiceItem,
} from '@/features/mechanic/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

type ActivityFilter = 'all' | 'orders' | 'status';

const ACTIVITY_FILTERS: SegmentedOption<ActivityFilter>[] = [
  { value: 'all', label: 'Semua' },
  { value: 'orders', label: 'Order & Bayar' },
  { value: 'status', label: 'Status' },
];

const STATUS_TYPES = new Set(['online_status', 'login']);

function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (dayKey(iso) === dayKey(today.toISOString())) return 'Hari ini';
  if (dayKey(iso) === dayKey(yesterday.toISOString())) return 'Kemarin';
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface DayGroup {
  key: string;
  label: string;
  items: ActivityItem[];
}

export default function MechanicActivityScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const [items, setItems] = useState<ActivityItem[]>([]);
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [invoiceItemsByRequest, setInvoiceItemsByRequest] = useState<
    Record<string, OrderInvoiceItem[]>
  >({});
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await listMyActivity());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const toggleInvoiceDetail = useCallback(
    async (item: ActivityItem) => {
      if (item.activity_type !== 'invoice_sent' || !item.related_entity_id) return;
      const requestId = item.related_entity_id;
      setExpandedId((prev) => (prev === item.id ? null : item.id));
      if (invoiceItemsByRequest[requestId]) return;

      setDetailLoadingId(item.id);
      try {
        const rows = await listOrderInvoiceItems(requestId);
        setInvoiceItemsByRequest((prev) => ({ ...prev, [requestId]: rows }));
      } catch {
        // Rincian bersifat pelengkap; ringkasan aktivitas tetap tampil.
      } finally {
        setDetailLoadingId(null);
      }
    },
    [invoiceItemsByRequest],
  );

  const groups = useMemo<DayGroup[]>(() => {
    const visible = items.filter((item) => {
      if (filter === 'status') return STATUS_TYPES.has(item.activity_type);
      if (filter === 'orders') return !STATUS_TYPES.has(item.activity_type);
      return true;
    });

    const map = new Map<string, DayGroup>();
    for (const item of visible) {
      const key = dayKey(item.created_at);
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, { key, label: dayLabel(item.created_at), items: [item] });
      }
    }
    return Array.from(map.values());
  }, [items, filter]);

  const listHeader = (
    <View style={styles.listHeader}>
      <Segmented options={ACTIVITY_FILTERS} value={filter} onChange={setFilter} />
    </View>
  );

  const emptyContent = error ? (
    <ErrorState onRetry={() => void load()} />
  ) : (
    <EmptyState
      icon="pulse-outline"
      message={
        filter === 'all'
          ? 'Belum ada aktivitas'
          : 'Tidak ada aktivitas di filter ini'
      }
      hint="Aktivitas seperti menerima order, mengirim tagihan, atau mengubah status siaga akan tampil di sini."
    />
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Aktivitas"
        subtitle="Jejak aktivitas akun montirmu"
        showBack={false}
      />
      {loading ? (
        <LoadingState message="Memuat aktivitas..." />
      ) : (
        <FlatList
          data={error ? [] : groups}
          keyExtractor={(group) => group.key}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={emptyContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={theme.colors.actionPrimaryBg}
              colors={[theme.colors.actionPrimaryBg]}
            />
          }
          renderItem={({ item: group }) => (
            <View style={styles.group}>
              <AppText variant="overline" tone="muted" style={styles.groupLabel}>
                {group.label}
              </AppText>

              <Surface variant="default" padding="none" style={styles.groupCard}>
                {group.items.map((item, index) => {
                  const meta = getActivityMeta(item.activity_type);
                  const tonePalette = theme.tones[meta.tone];
                  const last = index === group.items.length - 1;
                  const canExpand =
                    item.activity_type === 'invoice_sent' &&
                    Boolean(item.related_entity_id);
                  const canOpenOrder =
                    item.related_entity_type === 'service_request' &&
                    Boolean(item.related_entity_id);
                  const expanded = expandedId === item.id;
                  const detailRows = item.related_entity_id
                    ? invoiceItemsByRequest[item.related_entity_id] ?? []
                    : [];

                  return (
                    <View key={item.id}>
                      <View style={styles.row}>
                        <View
                          style={[
                            styles.iconCircle,
                            { backgroundColor: tonePalette.bg },
                          ]}
                        >
                          <Ionicons
                            name={meta.icon}
                            size={17}
                            color={tonePalette.fg}
                          />
                        </View>

                        <View style={styles.copy}>
                          <View style={styles.titleRow}>
                            <AppText variant="bodyStrong" style={styles.title}>
                              {meta.label}
                            </AppText>
                            <AppText variant="caption" tone="muted" tabular>
                              {timeLabel(item.created_at)}
                            </AppText>
                          </View>

                          {item.description ? (
                            <AppText variant="caption" tone="secondary">
                              {item.description}
                            </AppText>
                          ) : null}

                          {canExpand || canOpenOrder ? (
                            <View style={styles.rowActions}>
                              {canExpand ? (
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={
                                    expanded
                                      ? 'Sembunyikan rincian tagihan'
                                      : 'Lihat rincian tagihan'
                                  }
                                  onPress={() => void toggleInvoiceDetail(item)}
                                  style={({ pressed }) => [
                                    styles.inlineBtn,
                                    pressed && styles.pressed,
                                  ]}
                                >
                                  <AppText variant="label" tone="info">
                                    {expanded ? 'Tutup rincian' : 'Rincian tagihan'}
                                  </AppText>
                                  <Ionicons
                                    name={expanded ? 'chevron-up' : 'chevron-down'}
                                    size={14}
                                    color={theme.colors.statusInfoFg}
                                  />
                                </Pressable>
                              ) : null}

                              {canOpenOrder && item.related_entity_id ? (
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel="Lihat detail order"
                                  onPress={() =>
                                    router.push({
                                      pathname: '/(mechanic)/active-order/[id]',
                                      params: { id: item.related_entity_id as string },
                                    })
                                  }
                                  style={({ pressed }) => [
                                    styles.inlineBtn,
                                    pressed && styles.pressed,
                                  ]}
                                >
                                  <AppText variant="label" tone="brand">
                                    Lihat order
                                  </AppText>
                                  <Ionicons
                                    name="arrow-forward"
                                    size={13}
                                    color={theme.colors.textBrand}
                                  />
                                </Pressable>
                              ) : null}
                            </View>
                          ) : null}

                          {canExpand && expanded ? (
                            <Surface variant="subtle" padding="md" style={styles.invoiceDetail}>
                              {detailLoadingId === item.id ? (
                                <AppText variant="caption" tone="muted">
                                  Memuat rincian…
                                </AppText>
                              ) : detailRows.length === 0 ? (
                                <AppText variant="caption" tone="muted">
                                  Rincian tagihan tidak tersedia.
                                </AppText>
                              ) : (
                                <>
                                  {detailRows.map((row) => (
                                    <View key={row.id} style={styles.invoiceDetailRow}>
                                      <AppText
                                        variant="caption"
                                        tone="secondary"
                                        numberOfLines={2}
                                        style={styles.invoiceDetailLabel}
                                      >
                                        {row.description}
                                      </AppText>
                                      <AppText variant="label" tabular>
                                        {formatIDR(row.amount)}
                                      </AppText>
                                    </View>
                                  ))}
                                  <View style={styles.invoiceDetailTotalRow}>
                                    <AppText variant="label" tone="secondary">
                                      Total
                                    </AppText>
                                    <AppText variant="label" tabular>
                                      {formatIDR(
                                        detailRows.reduce(
                                          (sum, row) => sum + row.amount,
                                          0,
                                        ),
                                      )}
                                    </AppText>
                                  </View>
                                </>
                              )}
                            </Surface>
                          ) : null}
                        </View>
                      </View>
                      {!last ? <HairlineDivider insetLeft={64} /> : null}
                    </View>
                  );
                })}
              </Surface>
            </View>
          )}
        />
      )}
    </View>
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
  },
  group: {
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
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  copy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  titleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  title: {
    flex: 1,
  },
  rowActions: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.md,
    marginTop: theme.spacing.xs,
  },
  inlineBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingVertical: 2,
  },
  invoiceDetail: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  invoiceDetailRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
  },
  invoiceDetailLabel: {
    flex: 1,
  },
  invoiceDetailTotalRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
    paddingTop: theme.spacing.xs,
    marginTop: theme.spacing.xxs,
  },
  pressed: {
    opacity: 0.72,
  },
});
