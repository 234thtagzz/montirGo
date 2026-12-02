import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { createRealtimeChannel } from '@/lib/realtime';
import { readSession } from '@/lib/auth-session';
import { useForegroundEpoch } from '@/hooks/use-foreground';
import { supabase } from '@/lib/supabase';
import {
  categoryForClientNotificationType,
  isUrgentClientNotificationType,
} from './live-order-notification';
import { prepareNotifications, presentLocalAlert } from './local';
import { registerPushToken } from './push';

interface RawNotificationRow {
  title?: string | null;
  body?: string | null;
  type?: string | null;
  related_entity_type?: string | null;
  related_entity_id?: string | null;
}

/**
 * Menyiapkan notifikasi HP + menghitung notifikasi in-app untuk client.
 *
 * Pengajuan montir (`mechanic_assigned`) harus dikonfirmasi client dalam 5
 * menit. Provider ini menampilkan banner lokal begitu notifikasi
 * `assignment_requested` masuk, dan mengarahkan ke detail pesanan saat diketuk
 * — di sana lembar konfirmasi montir terbuka otomatis.
 */
export function ClientAlertsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const foregroundEpoch = useForegroundEpoch();

  // Izin notifikasi + aksi saat notifikasi HP diketuk.
  useEffect(() => {
    void prepareNotifications();

    const openFromResponse = (response: Notifications.NotificationResponse | null) => {
      const data = response?.notification.request.content.data as
        | {
            requestId?: unknown;
            audience?: unknown;
            relatedEntityType?: unknown;
            relatedEntityId?: unknown;
          }
        | undefined;
      if (!data || data.audience === 'mechanic') return;
      const requestId =
        typeof data.requestId === 'string'
          ? data.requestId
          : data.relatedEntityType === 'service_request' && typeof data.relatedEntityId === 'string'
            ? data.relatedEntityId
            : null;
      if (!requestId) return;
      router.push({
        pathname: '/(client)/orders/[id]',
        params: { id: requestId },
      });
      // Hindari navigasi ulang bila respons yang sama dibaca lagi.
      Notifications.clearLastNotificationResponse();
    };

    // Aplikasi dibuka dari notifikasi (cold start).
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) openFromResponse(response);
    });

    const subscription = Notifications.addNotificationResponseReceivedListener(openFromResponse);
    return () => subscription.remove();
  }, [router]);

  // Tampilkan banner lokal saat notifikasi baru masuk.
  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      const session = await readSession().catch(() => null);
      const user = session?.user;
      if (!active || !user) return;

      void registerPushToken();

      channel = createRealtimeChannel(`client-notifications-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            if (!active) return;
            const row = payload.new as RawNotificationRow;
            const requestId =
              row.related_entity_type === 'service_request'
                ? (row.related_entity_id ?? null)
                : null;
            void presentLocalAlert({
              title: row.title ?? 'Notifikasi baru',
              body: row.body ?? null,
              audience: 'client',
              type: row.type ?? null,
              requestId,
              urgent: isUrgentClientNotificationType(row.type),
              categoryIdentifier: categoryForClientNotificationType(row.type),
              threadIdentifier: requestId ? `order-${requestId}` : undefined,
            });
          },
        )
        .subscribe();
    })();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
    // `foregroundEpoch` membuat langganan dipasang ulang setelah app kembali aktif.
  }, [foregroundEpoch]);

  return <>{children}</>;
}
