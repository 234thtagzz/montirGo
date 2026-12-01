/**
 * Live Order Notification — Tahap A (Kompatibel Expo Go & Development Build).
 *
 * - Memisahkan channel silent (`order-live-progress`) vs urgent (`orders-urgent`)
 *   untuk menghindari Android 15 Notification Cooldown.
 * - Menggunakan 1 identifier tetap per order (`order-live-${requestId}`) + `sticky: true`
 *   agar progres ter-update di tempat tanpa menumpuk di notification shade.
 *
 * Catatan Tahap B (Khusus Development Build / EAS Build):
 * Saat project berpindah ke native Development Build, render layer Android di file ini
 * dapat di-upgrade ke Custom Kotlin Module (`Notification.ProgressStyle` Android 16 /
 * `RemoteViews` dengan ikon kendaraan bergerak ala Alfagift) tanpa mengubah alur UI.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { OrderStatus, QuoteStatus } from '@/features/service-request/status';
import { lightTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

export const ORDERS_URGENT_CHANNEL_ID = 'orders-urgent';
export const ORDER_LIVE_PROGRESS_CHANNEL_ID = 'order-live-progress';

/** Identifier kategori notifikasi tanpa karakter `:` atau `-` sesuai batasan Expo. */
export const CATEGORY_ORDER_ASSIGNED = 'ORDER_ASSIGNED';
export const CATEGORY_ORDER_TRACKING = 'ORDER_TRACKING';
export const CATEGORY_ORDER_QUOTE = 'ORDER_QUOTE';

export const ACTION_CONFIRM_MECHANIC = 'confirm_mechanic';
export const ACTION_TRACK_MAP = 'track_map';
export const ACTION_REVIEW_QUOTE = 'review_quote';

const URGENT_CLIENT_NOTIFICATION_TYPES = new Set([
  'assignment_requested',
  'quote_submitted',
  'payment_requested',
  'order_payment',
  'mechanic_arrived',
]);

let categoriesReady = false;
const lastSignatureByOrder = new Map<string, string>();

export function isUrgentClientNotificationType(type: string | null | undefined): boolean {
  if (!type) return false;
  return URGENT_CLIENT_NOTIFICATION_TYPES.has(type);
}

export function categoryForClientNotificationType(
  type: string | null | undefined,
): string | undefined {
  if (type === 'assignment_requested') return CATEGORY_ORDER_ASSIGNED;
  if (type === 'quote_submitted') return CATEGORY_ORDER_QUOTE;
  if (type === 'assignment_accepted' || type === 'on_the_way') return CATEGORY_ORDER_TRACKING;
  return undefined;
}

/** Daftarkan tombol aksi cepat pada notification drawer (Tahap A). */
export async function registerOrderNotificationCategories(): Promise<void> {
  if (Platform.OS === 'web' || categoriesReady) return;
  categoriesReady = true;

  try {
    await Promise.all([
      Notifications.setNotificationCategoryAsync(CATEGORY_ORDER_ASSIGNED, [
        {
          identifier: ACTION_CONFIRM_MECHANIC,
          buttonTitle: 'Konfirmasi Montir',
          options: { opensAppToForeground: true },
        },
      ]),
      Notifications.setNotificationCategoryAsync(CATEGORY_ORDER_TRACKING, [
        {
          identifier: ACTION_TRACK_MAP,
          buttonTitle: 'Lacak di Peta',
          options: { opensAppToForeground: true },
        },
      ]),
      Notifications.setNotificationCategoryAsync(CATEGORY_ORDER_QUOTE, [
        {
          identifier: ACTION_REVIEW_QUOTE,
          buttonTitle: 'Tinjau Estimasi',
          options: { opensAppToForeground: true },
        },
      ]),
    ]);
  } catch {
    // Kategori bersifat opsional; notifikasi tetap tampil normal jika gagal.
  }
}

export interface LiveOrderNotificationInput {
  requestId: string;
  status: OrderStatus;
  quoteStatus?: QuoteStatus | null;
  mechanicName?: string | null;
  vehiclePlate?: string | null;
  etaLabel?: string | null;
  distanceLabel?: string | null;
  priceAmount?: number | null;
}

function buildLiveCopy(input: LiveOrderNotificationInput): {
  title: string;
  body: string;
  categoryIdentifier?: string;
} {
  const mechanic = input.mechanicName?.trim() || 'Montir MontirGo';

  switch (input.status) {
    case 'requested':
      return {
        title: 'Tahap 1/4 · Mencari montir terdekat',
        body: 'Permintaanmu sedang diteruskan ke montir siaga di sekitarmu.',
      };
    case 'mechanic_assigned':
      return {
        title: 'Tahap 1/4 · Konfirmasi montir (5 mnt)',
        body: `${mechanic} siap menangani · Ketuk untuk meninjau & konfirmasi.`,
        categoryIdentifier: CATEGORY_ORDER_ASSIGNED,
      };
    case 'mechanic_accepted':
      return {
        title: 'Tahap 2/4 · Montir bersiap menuju lokasi',
        body: `${mechanic} menerima pesanan dan segera berangkat.`,
        categoryIdentifier: CATEGORY_ORDER_TRACKING,
      };
    case 'on_the_way': {
      const hasEta = Boolean(input.etaLabel && input.etaLabel !== '—');
      const hasDist = Boolean(input.distanceLabel && input.distanceLabel !== '—');
      const etaSuffix =
        input.etaLabel === 'Tiba'
          ? ' (Hampir tiba)'
          : hasEta
            ? ` (±${input.etaLabel})`
            : '';
      const details = [
        mechanic,
        hasDist ? input.distanceLabel : null,
        input.vehiclePlate?.trim() || null,
      ]
        .filter(Boolean)
        .join(' · ');
      return {
        title: `Tahap 2/4 · Montir menuju lokasimu${etaSuffix}`,
        body: details || 'Pantau pergerakan montir langsung di peta.',
        categoryIdentifier: CATEGORY_ORDER_TRACKING,
      };
    }
    case 'arrived': {
      if (input.quoteStatus === 'pending_approval') {
        return {
          title: 'Tahap 3/4 · Setujui estimasi biaya',
          body: `${mechanic} mengirim rincian biaya · Ketuk untuk meninjau.`,
          categoryIdentifier: CATEGORY_ORDER_QUOTE,
        };
      }
      if (input.quoteStatus === 'approved') {
        return {
          title: 'Tahap 3/4 · Perbaikan sedang dikerjakan',
          body: 'Estimasi disetujui · Montir mengerjakan perbaikan sesuai rincian.',
        };
      }
      if (input.quoteStatus === 'callout_only') {
        return {
          title: 'Tahap 3/4 · Biaya panggil saja',
          body: 'Menunggu penagihan biaya panggil pasti.',
        };
      }
      return {
        title: 'Tahap 3/4 · Montir memeriksa kendaraanmu',
        body: `${mechanic} sudah tiba di lokasi dan sedang mengecek kerusakan.`,
      };
    }
    case 'payment':
      return {
        title: 'Tahap 4/4 · Menunggu pembayaran',
        body: `${
          input.priceAmount != null ? `Total ${formatIDR(input.priceAmount)} · ` : ''
        }Pilih QRIS atau Tunai untuk menyelesaikan pesanan.`,
      };
    default:
      return {
        title: 'Pesanan MontirGo',
        body: 'Ketuk untuk melihat detail pesanan.',
      };
  }
}

export async function dismissLiveOrderNotification(requestId: string): Promise<void> {
  lastSignatureByOrder.delete(requestId);
  if (Platform.OS === 'web') return;
  try {
    await Notifications.dismissNotificationAsync(`order-live-${requestId}`);
  } catch {
    // Abaikan jika notifikasi sudah tidak ada.
  }
}

/**
 * Memperbarui 1 notifikasi ongoing di tempat untuk status pesanan aktif
 * dan otomatis menghapuskannya saat pesanan selesai (`paid` / `cancelled`).
 */
export async function syncLiveOrderNotification(
  input: LiveOrderNotificationInput,
): Promise<void> {
  if (Platform.OS === 'web') return;

  if (input.status === 'paid' || input.status === 'cancelled') {
    await dismissLiveOrderNotification(input.requestId);
    return;
  }

  const copy = buildLiveCopy(input);
  const signature = `${input.status}|${input.quoteStatus ?? ''}|${copy.title}|${copy.body}`;
  if (lastSignatureByOrder.get(input.requestId) === signature) {
    return;
  }
  lastSignatureByOrder.set(input.requestId, signature);

  const shortId = input.requestId.slice(0, 8).toUpperCase();

  try {
    await Notifications.scheduleNotificationAsync({
      identifier: `order-live-${input.requestId}`,
      content: {
        title: copy.title,
        subtitle: `#${shortId}`,
        body: copy.body,
        sound: false,
        sticky: true,
        autoDismiss: false,
        color: lightTheme.colors.actionPrimaryBg,
        threadIdentifier: `order-${input.requestId}`,
        categoryIdentifier: copy.categoryIdentifier,
        data: {
          requestId: input.requestId,
          audience: 'client',
          type: 'live_progress',
          silent: true,
        },
      },
      trigger:
        Platform.OS === 'android' ? { channelId: ORDER_LIVE_PROGRESS_CHANNEL_ID } : null,
    });
  } catch {
    // Notifikasi live bersifat pelengkap; abaikan jika gagal di simulator/Expo Go tertentu.
  }
}
