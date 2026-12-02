// Notifikasi lokal (notification shade HP) berbasis expo-notifications.
//
// Catatan: notifikasi lokal hanya bisa muncul selama aplikasi masih hidup
// (foreground/background singkat). Notifikasi saat aplikasi benar-benar
// ditutup membutuhkan push notification (token Expo + FCM/APNs) dan build
// development/production.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  ORDER_LIVE_PROGRESS_CHANNEL_ID,
  ORDERS_URGENT_CHANNEL_ID,
  registerOrderNotificationCategories,
} from '@/features/notifications/live-order-notification';
import { lightTheme } from '@/theme';

export const REQUESTS_CHANNEL_ID = 'requests';
export const ORDERS_CHANNEL_ID = ORDERS_URGENT_CHANNEL_ID;
export { ORDER_LIVE_PROGRESS_CHANNEL_ID, ORDERS_URGENT_CHANNEL_ID };

// Suara notifikasi kustom yang didaftarkan di plugin `expo-notifications`
// pada `app.json` (`sounds`). iOS mewajibkan nama file beserta ekstensinya,
// sedangkan Android mengabaikan ekstensi saat mencari resource `res/raw`.
const ALERT_SOUND =
  Platform.OS === 'ios'
    ? 'montirgo_alert_ios.aiff'
    : 'montirgo_alert.mp3';

/** Menentukan layar yang dibuka saat notifikasi lokal diketuk. */
export type LocalAlertAudience = 'client' | 'mechanic';

// Banner urgent tetap tampil walau aplikasi sedang dibuka, sedangkan live progress
// silent hanya diperbarui di notification drawer tanpa menjatuhkan banner.
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const data = notification.request.content.data as { silent?: unknown } | undefined;
    const isSilent = data?.silent === true;
    return {
      shouldShowBanner: !isSilent,
      shouldShowList: true,
      shouldPlaySound: !isSilent,
      shouldSetBadge: false,
    };
  },
});

let channelReady = false;

// `Notifications.IosAuthorizationStatus.PROVISIONAL` dan
// `Notifications.AndroidImportance` adalah enum re-export yang tidak
// selalu terbaca oleh rule eslint import/namespace.
const IOS_PROVISIONAL = 3;
const ANDROID_IMPORTANCE_LOW = 4;
const ANDROID_IMPORTANCE_HIGH = 6;

function isGranted(status: Notifications.NotificationPermissionsStatus): boolean {
  return status.granted || status.ios?.status === IOS_PROVISIONAL;
}

/** Siapkan 3 channel Android (urgent vs silent progress) + minta izin notifikasi. */
export async function prepareNotifications(): Promise<boolean> {
  if (Platform.OS === 'android' && !channelReady) {
    channelReady = true;
    await Promise.all([
      Notifications.setNotificationChannelAsync(REQUESTS_CHANNEL_ID, {
        name: 'Request masuk',
        description: 'Pemberitahuan saat ada request baru di sekitarmu.',
        importance: ANDROID_IMPORTANCE_HIGH as Notifications.AndroidImportance,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: lightTheme.colors.actionPrimaryBg,
        sound: ALERT_SOUND,
      }).catch(() => {}),
      Notifications.setNotificationChannelAsync(ORDERS_URGENT_CHANNEL_ID, {
        name: 'Aksi & Konfirmasi Pesanan',
        description: 'Notifikasi penting saat montir mengajukan diri, kirim estimasi, atau tagihan.',
        importance: ANDROID_IMPORTANCE_HIGH as Notifications.AndroidImportance,
        vibrationPattern: [0, 250, 200, 250],
        lightColor: lightTheme.colors.actionPrimaryBg,
        sound: ALERT_SOUND,
      }).catch(() => {}),
      Notifications.setNotificationChannelAsync(ORDER_LIVE_PROGRESS_CHANNEL_ID, {
        name: 'Progres Perjalanan Montir',
        description: 'Pembaruan status dan estimasi waktu tiba secara senyap.',
        importance: ANDROID_IMPORTANCE_LOW as Notifications.AndroidImportance,
        enableVibrate: false,
        sound: null,
        lightColor: lightTheme.colors.actionPrimaryBg,
      }).catch(() => {}),
    ]);
  }

  await registerOrderNotificationCategories();

  try {
    const current = await Notifications.getPermissionsAsync();
    if (isGranted(current)) return true;

    const asked = await Notifications.requestPermissionsAsync();
    return isGranted(asked);
  } catch {
    return false;
  }
}

interface LocalAlertInput {
  title: string;
  body?: string | null;
  /** Request yang bisa dibuka saat notifikasi diketuk. */
  requestId?: string | null;
  /** Jenis notifikasi (`assignment_requested`, `new_request`, dst.). */
  type?: string | null;
  /** Siapa penerima notifikasi; menentukan tujuan navigasi. */
  audience?: LocalAlertAudience;
  /** Urgent = bunyi + heads-up; non-urgent pada client = silent drawer update. */
  urgent?: boolean;
  categoryIdentifier?: string;
  threadIdentifier?: string;
}

/** Tampilkan notifikasi lokal seketika di notification shade HP. */
export async function presentLocalAlert({
  title,
  body,
  requestId,
  type,
  audience = 'mechanic',
  urgent = true,
  categoryIdentifier,
  threadIdentifier,
}: LocalAlertInput): Promise<void> {
  if (Platform.OS === 'web') return;

  const isSilentClient = audience === 'client' && !urgent;
  const channelId =
    audience === 'client'
      ? isSilentClient
        ? ORDER_LIVE_PROGRESS_CHANNEL_ID
        : ORDERS_URGENT_CHANNEL_ID
      : REQUESTS_CHANNEL_ID;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body: body ?? undefined,
        sound: isSilentClient ? false : ALERT_SOUND,
        color: lightTheme.colors.actionPrimaryBg,
        categoryIdentifier,
        threadIdentifier: threadIdentifier ?? (requestId ? `order-${requestId}` : undefined),
        data: requestId
          ? {
              requestId,
              audience,
              type: type ?? null,
              silent: isSilentClient,
            }
          : { silent: isSilentClient },
      },
      trigger: Platform.OS === 'android' ? { channelId } : null,
    });
  } catch {
    // Notifikasi bersifat pelengkap — jangan sampai mengganggu alur aplikasi.
  }
}
