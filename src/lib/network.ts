import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * Deteksi koneksi internet perangkat.
 *
 * Aplikasi montir memakai ini untuk dua hal:
 *   1. Mencegah montir mengambil request saat perangkat benar-benar offline
 *      (panggilan RPC pasti gagal tanpa koneksi).
 *   2. Menampilkan status + memuat ulang data begitu koneksi pulih.
 *
 * Notifikasi request tetap datang saat offline karena dikirim lewat layanan
 * push OS (FCM/APNs) oleh server, bukan lewat koneksi aplikasi.
 */

export interface NetworkStatus {
  /** false = perangkat tanpa jaringan; true = ada jaringan; null = belum diketahui. */
  isConnected: boolean | null;
  /** false = internet tidak terjangkau; true = terjangkau; null = belum diketahui. */
  isInternetReachable: boolean | null;
  /** true bila perangkat jelas tidak bisa menjangkau server. */
  isOffline: boolean;
}

function derive(state: NetInfoState | null): NetworkStatus {
  const isConnected = state?.isConnected ?? null;
  const isInternetReachable = state?.isInternetReachable ?? null;
  return {
    isConnected,
    isInternetReachable,
    // `isInternetReachable` bisa null saat NetInfo masih memeriksa; pada kondisi
    // itu kita belum menyimpulkan offline agar tidak salah memblokir aksi.
    isOffline: isConnected === false || isInternetReachable === false,
  };
}

let snapshot: NetworkStatus = derive(null);
let started = false;
const listeners = new Set<() => void>();

function commit(state: NetInfoState): void {
  snapshot = derive(state);
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Satu listener gagal tidak boleh menghentikan yang lain.
    }
  });
}

function ensureStarted(): void {
  if (started) return;
  started = true;
  // addEventListener langsung mengirim state saat ini, lalu setiap perubahan.
  NetInfo.addEventListener((state) => commit(state));
}

function subscribe(listener: () => void): () => void {
  ensureStarted();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): NetworkStatus {
  return snapshot;
}

/** Status jaringan terakhir yang diketahui (untuk pemakaian non-hook). */
export function getNetworkStatus(): NetworkStatus {
  return snapshot;
}

/**
 * Pastikan perangkat online sebelum aksi yang wajib menghubungi server.
 * Melempar error ramah bila jelas offline. Bila deteksi gagal/tidak diketahui,
 * dianggap online agar request tetap dicoba (RPC tetap punya error sendiri).
 */
export async function assertOnline(message: string): Promise<void> {
  const state = await NetInfo.fetch().catch(() => null);
  if (state) commit(state);
  if (derive(state).isOffline) {
    throw new Error(message);
  }
}

/** Hook status jaringan reaktif; semua komponen berbagi satu subscription. */
export function useNetworkStatus(): NetworkStatus {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Jalankan `callback` saat perangkat beralih dari offline ke online.
 * Berguna untuk memuat ulang data yang sempat gagal selama terputus.
 */
export function useOnReconnect(callback: () => void): void {
  const { isOffline } = useNetworkStatus();
  const wasOffline = useRef(isOffline);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (wasOffline.current && !isOffline) {
      callbackRef.current();
    }
    wasOffline.current = isOffline;
  }, [isOffline]);
}
