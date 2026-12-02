import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useToast } from '@/components/ui/toast';
import {
  NotificationInbox,
  type NotificationVisual,
} from '@/features/notifications/components/notification-inbox';
import { useMechanicAlerts } from '@/features/notifications/mechanic-alerts';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from '@/features/notifications/service';

function metaFor(type: string): NotificationVisual {
  if (type === 'new_request') {
    return { icon: 'flash-outline', tone: 'info' };
  }
  if (type === 'payment' || type === 'assignment_confirmed' || type === 'quote_approved') {
    return { icon: 'checkmark-circle-outline', tone: 'success' };
  }
  if (
    type === 'assignment_requested' ||
    type === 'assignment_expired' ||
    type === 'quote_submitted' ||
    type === 'quote_revision_requested' ||
    type === 'quote_addon_requested'
  ) {
    return { icon: 'time-outline', tone: 'warning' };
  }
  if (type === 'assignment_rejected' || type === 'assignment_cancelled') {
    return { icon: 'close-circle-outline', tone: 'danger' };
  }
  if (type === 'quote_callout_only' || type === 'quote_withdrawn') {
    return { icon: 'receipt-outline', tone: 'neutral' };
  }
  return { icon: 'notifications-outline', tone: 'neutral' };
}

export default function MechanicNotificationsScreen() {
  const router = useRouter();
  const { refresh } = useMechanicAlerts();
  const { showToast } = useToast();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await listMyNotifications();
      setItems(rows);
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

  const handlePressItem = (item: AppNotification) => {
    if (!item.is_read) {
      setItems((current) =>
        current.map((row) => (row.id === item.id ? { ...row, is_read: true } : row)),
      );
      void markNotificationRead(item.id)
        .then(() => refresh())
        .catch(() => {});
    }

    if (item.related_entity_type === 'service_request' && item.related_entity_id) {
      if (item.type === 'new_request') {
        router.push({
          pathname: '/(mechanic)/request/[id]',
          params: { id: item.related_entity_id },
        });
        return;
      }
      router.push({
        pathname: '/(mechanic)/active-order/[id]',
        params: { id: item.related_entity_id },
      });
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setItems((current) => current.map((row) => ({ ...row, is_read: true })));
    try {
      await markAllNotificationsRead();
      await refresh();
      showToast({ tone: 'success', message: 'Semua notifikasi ditandai terbaca.' });
    } catch {
      void load();
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <NotificationInbox
      title="Notifikasi"
      subtitle="Request baru & info terbaru"
      items={items}
      loading={loading}
      refreshing={refreshing}
      error={error}
      markingAll={markingAll}
      emptyHint="Saat ada request baru atau pembaruan estimasi, pemberitahuannya muncul di sini."
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
      onRetry={() => void load()}
      getVisual={metaFor}
      isActionable={(item) =>
        item.related_entity_type === 'service_request' && Boolean(item.related_entity_id)
      }
      onPressItem={handlePressItem}
      onMarkAllRead={() => void handleMarkAllRead()}
    />
  );
}
