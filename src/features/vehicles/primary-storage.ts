import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = 'montirgo:primary_vehicle:';

function storageKey(userId: string): string {
  return `${KEY_PREFIX}${userId}`;
}

/**
 * Mengambil ID kendaraan utama yang disimpan secara lokal di perangkat per user.
 */
export async function getPrimaryVehicleId(userId: string): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Menyimpan atau menghapus pilihan kendaraan utama di AsyncStorage.
 */
export async function setPrimaryVehicleId(
  userId: string,
  vehicleId: string | null,
): Promise<void> {
  try {
    if (!vehicleId) {
      await AsyncStorage.removeItem(storageKey(userId));
      return;
    }
    await AsyncStorage.setItem(storageKey(userId), vehicleId);
  } catch {
    // Abaikan kegagalan penyimpanan lokal agar UI tetap responsif.
  }
}

/**
 * Mengurutkan daftar kendaraan sehingga kendaraan utama tampil di posisi teratas.
 */
export function sortVehiclesWithPrimary<T extends { id: string }>(
  vehicles: T[],
  primaryId: string | null,
): T[] {
  if (!primaryId) return vehicles;
  const primaryIndex = vehicles.findIndex((item) => item.id === primaryId);
  if (primaryIndex <= 0) return vehicles;
  const copy = [...vehicles];
  const [primary] = copy.splice(primaryIndex, 1);
  copy.unshift(primary);
  return copy;
}
