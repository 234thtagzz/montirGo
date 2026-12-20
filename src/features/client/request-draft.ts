import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  COMMON_SYMPTOM_CHIPS,
  EMPTY_INLINE_VEHICLE,
  type InlineVehicleDraft,
} from './request/booking-logic';
import type { CalloutFeeTier, VehicleType } from './types';

export const REQUEST_DRAFT_TTL_MS = 2 * 60 * 60 * 1000;

const VALID_SYMPTOM_KEYS = new Set(COMMON_SYMPTOM_CHIPS.map((c) => c.key));

export interface RequestDraft {
  categoryKey: string | null;
  calloutTier: CalloutFeeTier;
  vehicleId: string | null;
  useInlineVehicle: boolean;
  inlineVehicle: InlineVehicleDraft;
  selectedSymptoms: string[];
  issue: string;
  address: string;
  landmark: string;
  coords: { lat: number; lng: number } | null;
  phone: string | null;
  notes: string;
  savedAt: number;
}

function draftKey(userId: string): string {
  return `@montirgo/request_draft_v2:${userId}`;
}

function sanitizeVehicleType(value: unknown): VehicleType {
  if (value === 'mobil' || value === 'lainnya') return value;
  return 'motor';
}

function sanitizeInlineVehicle(raw: unknown): InlineVehicleDraft {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_INLINE_VEHICLE };
  }
  const v = raw as Partial<InlineVehicleDraft>;
  return {
    type: sanitizeVehicleType(v.type),
    brand: typeof v.brand === 'string' ? v.brand : '',
    model: typeof v.model === 'string' ? v.model : '',
    year: typeof v.year === 'string' ? v.year : '',
    licensePlate: typeof v.licensePlate === 'string' ? v.licensePlate : '',
    notes: typeof v.notes === 'string' ? v.notes : '',
  };
}

export async function loadRequestDraft(userId: string): Promise<RequestDraft | null> {
  if (!userId) return null;
  try {
    const raw = await AsyncStorage.getItem(draftKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RequestDraft> | null;
    if (!parsed || typeof parsed.savedAt !== 'number') {
      await AsyncStorage.removeItem(draftKey(userId));
      return null;
    }
    if (Date.now() - parsed.savedAt > REQUEST_DRAFT_TTL_MS) {
      await AsyncStorage.removeItem(draftKey(userId));
      return null;
    }
    const selectedSymptoms = Array.isArray(parsed.selectedSymptoms)
      ? parsed.selectedSymptoms.filter(
          (item): item is string =>
            typeof item === 'string' && VALID_SYMPTOM_KEYS.has(item),
        )
      : [];

    return {
      categoryKey:
        typeof parsed.categoryKey === 'string' && parsed.categoryKey.trim()
          ? parsed.categoryKey
          : null,
      calloutTier:
        parsed.calloutTier === 'mobil' || parsed.calloutTier === 'derek'
          ? parsed.calloutTier
          : 'motor',
      vehicleId: typeof parsed.vehicleId === 'string' ? parsed.vehicleId : null,
      useInlineVehicle: Boolean(parsed.useInlineVehicle),
      inlineVehicle: sanitizeInlineVehicle(parsed.inlineVehicle),
      selectedSymptoms,
      issue: typeof parsed.issue === 'string' ? parsed.issue : '',
      address: typeof parsed.address === 'string' ? parsed.address : '',
      landmark: typeof parsed.landmark === 'string' ? parsed.landmark : '',
      coords:
        parsed.coords &&
        typeof parsed.coords.lat === 'number' &&
        typeof parsed.coords.lng === 'number'
          ? parsed.coords
          : null,
      phone: typeof parsed.phone === 'string' ? parsed.phone : null,
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      savedAt: parsed.savedAt,
    };
  } catch {
    await AsyncStorage.removeItem(draftKey(userId)).catch(() => {});
    return null;
  }
}

export async function saveRequestDraft(
  userId: string,
  draft: Omit<RequestDraft, 'savedAt'>,
): Promise<void> {
  if (!userId) return;
  try {
    await AsyncStorage.setItem(
      draftKey(userId),
      JSON.stringify({ ...draft, savedAt: Date.now() } satisfies RequestDraft),
    );
  } catch {
    // Penyimpanan draf bersifat pelengkap saat offline / sinyal lemah.
  }
}

export async function clearRequestDraft(userId: string): Promise<void> {
  if (!userId) return;
  try {
    await AsyncStorage.removeItem(draftKey(userId));
  } catch {
    // Abaikan kegagalan hapus cache.
  }
}
