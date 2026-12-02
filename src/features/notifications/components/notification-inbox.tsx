import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons, type IconName } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Segmented, type SegmentedOption } from '@/components/ui/segmented';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import type { AppNotification } from '@/features/notifications/service';
import { useAppTheme, useThemedStyles, type AppTheme, type SemanticTone } from '@/theme';
import { formatDateTime } from '@/utils/format';

export interface NotificationVisual {
  icon: IconName;
  tone: SemanticTone;
}

type NotificationFilter = 'all' | 'unread' | 'orders';

interface DayGroup {
  key: string;
  label: string;
  items: AppNotification[];
}

interface NotificationInboxProps {
  title: string;
  subtitle: string;
  items: AppNotification[];
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  emptyHint: string;
  markingAll?: boolean;
  onRefresh: () => void;
  onRetry: () => void;
  getVisual: (type: string) => NotificationVisual;
  isActionable: (item: AppNotification) => boolean;
  onPressItem: (item: AppNotification) => void;
  onMarkAllRead: () => void;
}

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
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Kotak masuk notifikasi seragam untuk Client dan Montir dengan penandaan
 * dibaca manual (tombol header + saat diketuk) dan filter ringan.
 */
export function NotificationInbox({
  title,
  subtitle,
  items,
  loading,
  refreshing,
  error,
  emptyHint,
  markingAll = false,
  onRefresh,
  onRetry,
  getVisual,
  isActionable,
  onPressItem,
  onMarkAllRead,
}: NotificationInboxProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [filter, setFilter] = useState<NotificationFilter>('all');

  const unreadCount = useMemo(
    () => items.filter((item) => !item.is_read).length,
    [items],
  );

  const filterOptions = useMemo<SegmentedOption<NotificationFilter>[]>(
    () => [
      { value: 'all', label: 'Semua' },
      {
        value: 'unread',
        label: unreadCount > 0 ? `Belum (${unreadCount})` : 'Belum dibaca',
      },
      { value: 'orders', label: 'Pesanan' },
    ],
    [unreadCount],
  );

  const groups = useMemo<DayGroup[]>(() => {
    const visible = items.filter((item) => {
      if (filter === 'unread') return !item.is_read;
      if (filter === 'orders') {
        return item.related_entity_type === 'service_request' && Boolean(item.related_entity_id);
      }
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

  const headerRight =
    unreadCount > 0 ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tandai semua notifikasi sudah dibaca"
        disabled={markingAll}
        onPress={onMarkAllRead}
        style={({ pressed }) => [styles.markAllBtn, pressed && styles.pressed]}
      >
        <Ionicons name="checkmark-done" size={15} color={theme.colors.textBrand} />
        <AppText variant="caption" tone="brand" style={styles.markAllText}>
          Tandai dibaca
        </AppText>
      </Pressable>
    ) : undefined;

  const listHeader = !error ? (
    <View style={styles.filterWrap}>
      <Segmented options={filterOptions} value={filter} onChange={setFilter} />
    </View>
  ) : undefined;

  const emptyContent = error ? (
    <ErrorState onRetry={onRetry} />
  ) : (
    <EmptyState
      icon="notifications-outline"
      message={
        filter === 'unread'
          ? 'Semua notifikasi sudah dibaca'
          : 'Belum ada notifikasi'
      }
      hint={emptyHint}
    />
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title={title} subtitle={subtitle} right={headerRight} />

      {loading ? (
        <LoadingState message="Memuat notifikasi..." />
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
              onRefresh={onRefresh}
              tintColor={theme.colors.actionPrimaryAltBg}
              colors={[theme.colors.actionPrimaryAltBg]}
            />
          }
          renderItem={({ item: group }) => (
            <View style={styles.group}>
              <AppText variant="overline" tone="muted" style={styles.groupLabel}>
                {group.label}
              </AppText>

              <Surface variant="default" padding="none" style={styles.inboxCard}>
                {group.items.map((item, index) => {
                  const visual = getVisual(item.type);
                  const palette = theme.tones[visual.tone];
                  const actionable = isActionable(item);
                  const tappable = actionable || !item.is_read;

                  return (
                    <View key={item.id}>
                      <Pressable
                        accessibilityRole={tappable ? 'button' : undefined}
                        accessibilityLabel={item.title}
                        disabled={!tappable}
                        onPress={() => onPressItem(item)}
                        style={({ pressed }) => [
                          styles.row,
                          !item.is_read && styles.rowUnread,
                          pressed && tappable && styles.pressed,
                        ]}
                      >
                        <View style={[styles.iconBox, { backgroundColor: palette.bg }]}>
                          <Ionicons name={visual.icon} size={18} color={palette.fg} />
                        </View>

                        <View style={styles.copy}>
                          <AppText
                            variant={item.is_read ? 'body' : 'bodyStrong'}
                            tone="primary"
                          >
                            {item.title}
                          </AppText>
                          {item.body ? (
                            <AppText
                              variant="caption"
                              tone="secondary"
                              numberOfLines={3}
                            >
                              {item.body}
                            </AppText>
                          ) : null}
                          <AppText variant="caption" tone="muted" tabular>
                            {formatDateTime(item.created_at)}
                          </AppText>
                        </View>

                        <View style={styles.trailing}>
                          {!item.is_read ? <View style={styles.unreadDot} /> : null}
                          {actionable ? (
                            <Ionicons
                              name="chevron-forward"
                              size={16}
                              color={theme.colors.textMuted}
                            />
                          ) : null}
                        </View>
                      </Pressable>
                      {index < group.items.length - 1 ? <HairlineDivider insetLeft={66} /> : null}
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
  markAllBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    minHeight: 34,
  },
  markAllText: {
    fontFamily: theme.fontFamily.semibold,
  },
  content: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.xxxl,
  },
  filterWrap: {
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
  inboxCard: {
    overflow: 'hidden' as const,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.bgSurface,
  },
  rowUnread: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: theme.radii.sm,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  trailing: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    marginTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.actionPrimaryBg,
  },
  pressed: {
    opacity: 0.74,
  },
});
