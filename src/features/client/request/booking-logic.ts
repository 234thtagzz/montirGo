import type { CalloutFeeTier, VehicleType } from '../types';

export interface SymptomChipOption {
  readonly key: string;
  readonly label: string;
}

export const COMMON_SYMPTOM_CHIPS: readonly SymptomChipOption[] = [
  { key: 'no_start', label: 'Tidak bisa distarter' },
  { key: 'engine_dead', label: 'Mesin mati mendadak' },
  { key: 'flat_tire', label: 'Ban bocor / kempes' },
  { key: 'battery_electric', label: 'Aki / kelistrikan mati' },
  { key: 'out_of_fuel', label: 'Kehabisan bensin' },
  { key: 'overheat_smoke', label: 'Overheat / keluar asap' },
];

export interface InlineVehicleDraft {
  type: VehicleType;
  brand: string;
  model: string;
  year: string;
  licensePlate: string;
  notes: string;
}

export const EMPTY_INLINE_VEHICLE: InlineVehicleDraft = {
  type: 'motor',
  brand: '',
  model: '',
  year: '',
  licensePlate: '',
  notes: '',
};

export interface Step1ValidationResult {
  valid: boolean;
  coordsError: string | null;
}

export interface InlineVehicleErrors {
  valid: boolean;
  brandError: string | null;
  modelError: string | null;
  plateError: string | null;
  yearError: string | null;
}

export interface BookingStep2ValidationInput {
  categoryKey: string | null;
  hasGarageVehicles: boolean;
  selectedVehicleId: string | null;
  useInlineVehicle: boolean;
  inlineVehicle: InlineVehicleDraft;
  selectedSymptoms: string[];
  issueText: string;
  contactPhone: string;
}

export interface BookingStep2ValidationResult {
  valid: boolean;
  categoryError: string | null;
  vehicleError: string | null;
  inlineVehicleErrors: InlineVehicleErrors;
  issueError: string | null;
  phoneError: string | null;
  firstErrorMessage: string | null;
}

export function getAllowedTiersForVehicleType(
  vehicleType: VehicleType | null,
): CalloutFeeTier[] {
  if (vehicleType === 'motor') return ['motor', 'derek'];
  if (vehicleType === 'mobil') return ['mobil', 'derek'];
  return ['motor', 'mobil', 'derek'];
}

export function resolveCalloutTier(input: {
  currentTier: CalloutFeeTier;
  vehicleType: VehicleType | null;
  categoryKey: string | null;
  explicitTier?: CalloutFeeTier | null;
}): CalloutFeeTier {
  if (input.categoryKey === 'derek') return 'derek';
  const allowed = getAllowedTiersForVehicleType(input.vehicleType);
  if (input.explicitTier && allowed.includes(input.explicitTier)) {
    return input.explicitTier;
  }
  if (allowed.includes(input.currentTier)) {
    return input.currentTier;
  }
  return allowed[0];
}

export function validateStep1Location(
  coords: { lat: number; lng: number } | null,
): Step1ValidationResult {
  if (
    !coords ||
    !Number.isFinite(coords.lat) ||
    !Number.isFinite(coords.lng)
  ) {
    return {
      valid: false,
      coordsError:
        'Aktifkan GPS atau geser pin di peta agar montir mengetahui lokasimu.',
    };
  }
  return { valid: true, coordsError: null };
}

export function validateInlineVehicle(
  draft: InlineVehicleDraft,
): InlineVehicleErrors {
  const brandError = !draft.brand.trim() ? 'Merek kendaraan wajib diisi.' : null;
  const modelError = !draft.model.trim() ? 'Model kendaraan wajib diisi.' : null;
  const plateError = !draft.licensePlate.trim()
    ? 'Nomor polisi wajib diisi.'
    : null;

  const trimmedYear = draft.year.trim();
  let yearError: string | null = null;
  if (trimmedYear) {
    const parsedYear = Number(trimmedYear);
    if (
      !/^\d{4}$/.test(trimmedYear) ||
      !Number.isInteger(parsedYear) ||
      parsedYear < 1980 ||
      parsedYear > 2100
    ) {
      yearError = 'Tahun kendaraan harus antara 1980 dan 2100.';
    }
  }

  return {
    valid: !brandError && !modelError && !plateError && !yearError,
    brandError,
    modelError,
    plateError,
    yearError,
  };
}

export function validateBookingStep2(
  input: BookingStep2ValidationInput,
): BookingStep2ValidationResult {
  const categoryError = !input.categoryKey
    ? 'Pilih jenis layanan terlebih dahulu.'
    : null;

  const emptyInlineErrors: InlineVehicleErrors = {
    valid: true,
    brandError: null,
    modelError: null,
    plateError: null,
    yearError: null,
  };

  const inlineVehicleErrors = input.useInlineVehicle
    ? validateInlineVehicle(input.inlineVehicle)
    : emptyInlineErrors;

  const vehicleError =
    !input.useInlineVehicle && !input.selectedVehicleId
      ? 'Pilih kendaraan atau isi detail kendaraan baru.'
      : null;

  const hasValidSymptom = input.selectedSymptoms.length > 0;
  const hasValidIssueText = input.issueText.trim().length >= 5;
  const issueError =
    !hasValidSymptom && !hasValidIssueText
      ? 'Pilih minimal 1 gejala atau jelaskan keluhan minimal 5 karakter.'
      : null;

  const digits = input.contactPhone.replace(/\D/g, '');
  const phoneError =
    !input.contactPhone.trim() || digits.length < 8
      ? 'Nomor WhatsApp wajib diisi minimal 8 digit agar montir dapat menghubungimu.'
      : null;

  const firstInlineError =
    inlineVehicleErrors.brandError ??
    inlineVehicleErrors.modelError ??
    inlineVehicleErrors.plateError ??
    inlineVehicleErrors.yearError;

  const firstErrorMessage =
    categoryError ?? vehicleError ?? firstInlineError ?? issueError ?? phoneError;

  return {
    valid: !firstErrorMessage,
    categoryError,
    vehicleError,
    inlineVehicleErrors,
    issueError,
    phoneError,
    firstErrorMessage,
  };
}

export function getSymptomLabels(keys: string[]): string[] {
  const labelMap = new Map(COMMON_SYMPTOM_CHIPS.map((c) => [c.key, c.label]));
  return keys
    .map((key) => labelMap.get(key))
    .filter((label): label is string => Boolean(label));
}

export function composeSubmissionPayload(input: {
  categoryLabel: string | null;
  selectedSymptomKeys: string[];
  issueText: string;
  address: string;
  landmark: string;
}): {
  issueDescription: string;
  symptoms: string | null;
  address: string | null;
} {
  const symptomLabels = getSymptomLabels(input.selectedSymptomKeys);
  const symptoms = symptomLabels.length > 0 ? symptomLabels.join(', ') : null;

  const trimmedIssue = input.issueText.trim();
  const trimmedCategory = input.categoryLabel?.trim() || '';

  let issueDescription: string;
  if (trimmedIssue) {
    if (trimmedIssue.length < 5 && symptomLabels.length > 0) {
      issueDescription = `${symptomLabels.join(', ')} — ${trimmedIssue}`;
    } else {
      issueDescription = trimmedIssue;
    }
  } else if (trimmedCategory && symptomLabels.length > 0) {
    issueDescription = `${trimmedCategory}: ${symptomLabels.join(', ')}`;
  } else if (symptomLabels.length > 0) {
    issueDescription = symptomLabels.join(', ');
  } else {
    issueDescription = trimmedCategory;
  }

  const trimmedAddress = input.address.trim();
  const trimmedLandmark = input.landmark.trim();
  let address: string | null = null;
  if (trimmedAddress && trimmedLandmark) {
    address = `${trimmedAddress} · Patokan: ${trimmedLandmark}`;
  } else if (trimmedAddress) {
    address = trimmedAddress;
  } else if (trimmedLandmark) {
    address = `Patokan: ${trimmedLandmark}`;
  }

  return { issueDescription, symptoms, address };
}
