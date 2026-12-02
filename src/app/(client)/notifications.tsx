import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useToast } from '@/components/ui/toast';
import {
  NotificationInbox,
  type NotificationVisual,
} from '@/features/notifications/components/notification-inbox';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from '@/features/notifications/service';

const VISUALS: Record<string, NotificationVisual> = {
  assignment_requested: { icon: 'person-add-outline', tone: 'warning' },
  assignment_confirmed: { icon: 'checkmark-circle-outline', tone: 'success' },
  assignment_rejected: { icon: 'close-circle-outline', tone: 'danger' },
  assignment_expired: { icon: 'time-outline', tone: 'danger' },
  assignment_cancelled: { icon: 'close-circle-outline', tone: 'danger' },
  quote_submitted: { icon: 'document-text-outline', tone: 'warning' },
  payment: { icon: 'wallet-outline', tone: 'info' },
  review: { icon: 'star-outline', tone: 'warning' },
};

const FALLBACK_VISUAL: NotificationVisual = {
  icon: 'notifications-outline',
  tone: 'info',
};

export default function NotificationsScreen() {
  const router = useRouter();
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
      void markNotificationRead(item.id).catch(() => {});
    }

    if (item.related_entity_type === 'service_request' && item.related_entity_id) {
      router.push({
        pathname: '/(client)/orders/[id]',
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
      subtitle="Info terbaru seputar pesananmu"
      items={items}
      loading={loading}
      refreshing={refreshing}
      error={error}
      markingAll={markingAll}
      emptyHint="Pemberitahuan tentang pesanan dan montir akan muncul di sini."
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
      onRetry={() => void load()}
      getVisual={(type) => VISUALS[type] ?? FALLBACK_VISUAL}
      isActionable={(item) =>
        item.related_entity_type === 'service_request' && Boolean(item.related_entity_id)
      }
      onPressItem={handlePressItem}
      onMarkAllRead={() => void handleMarkAllRead()}
    />
  );
}
