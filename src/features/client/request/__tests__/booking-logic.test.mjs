import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMMON_SYMPTOM_CHIPS,
  EMPTY_INLINE_VEHICLE,
  composeSubmissionPayload,
  getAllowedTiersForVehicleType,
  resolveCalloutTier,
  validateBookingStep2,
  validateInlineVehicle,
  validateStep1Location,
} from '../booking-logic.ts';

test('COMMON_SYMPTOM_CHIPS berisi 6 chip gejala umum yang unik', () => {
  assert.equal(COMMON_SYMPTOM_CHIPS.length, 6);
  const keys = new Set(COMMON_SYMPTOM_CHIPS.map((c) => c.key));
  assert.equal(keys.size, 6);
  assert.deepEqual(
    COMMON_SYMPTOM_CHIPS.map((c) => c.key),
    [
      'no_start',
      'engine_dead',
      'flat_tire',
      'battery_electric',
      'out_of_fuel',
      'overheat_smoke',
    ],
  );
});

test('getAllowedTiersForVehicleType mengunci armada sesuai jenis kendaraan', () => {
  assert.deepEqual(getAllowedTiersForVehicleType('motor'), ['motor', 'derek']);
  assert.deepEqual(getAllowedTiersForVehicleType('mobil'), ['mobil', 'derek']);
  assert.deepEqual(getAllowedTiersForVehicleType('lainnya'), ['motor', 'mobil', 'derek']);
  assert.deepEqual(getAllowedTiersForVehicleType(null), ['motor', 'mobil', 'derek']);
});

test('resolveCalloutTier menyesuaikan armada saat jenis kendaraan berubah', () => {
  assert.equal(
    resolveCalloutTier({ currentTier: 'mobil', vehicleType: 'motor', categoryKey: 'ban' }),
    'motor',
  );
  assert.equal(
    resolveCalloutTier({ currentTier: 'motor', vehicleType: 'mobil', categoryKey: 'aki' }),
    'mobil',
  );
  assert.equal(
    resolveCalloutTier({ currentTier: 'derek', vehicleType: 'motor', categoryKey: 'ban' }),
    'derek',
  );
  assert.equal(
    resolveCalloutTier({ currentTier: 'motor', vehicleType: 'mobil', categoryKey: 'derek' }),
    'derek',
  );
  assert.equal(
    resolveCalloutTier({
      currentTier: 'motor',
      vehicleType: 'motor',
      categoryKey: 'ban',
      explicitTier: 'mobil',
    }),
    'motor',
  );
  assert.equal(
    resolveCalloutTier({
      currentTier: 'motor',
      vehicleType: 'mobil',
      categoryKey: 'ban',
      explicitTier: 'derek',
    }),
    'derek',
  );
});

test('validateStep1Location memvalidasi koordinat lokasi', () => {
  assert.equal(validateStep1Location(null).valid, false);
  assert.ok(validateStep1Location(null).coordsError);
  assert.equal(validateStep1Location({ lat: -6.2, lng: 106.8 }).valid, true);
  assert.equal(validateStep1Location({ lat: -6.2, lng: 106.8 }).coordsError, null);
});

test('validateInlineVehicle menolak field wajib kosong dan tahun tidak valid', () => {
  const emptyRes = validateInlineVehicle(EMPTY_INLINE_VEHICLE);
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.brandError);
  assert.ok(emptyRes.modelError);
  assert.ok(emptyRes.plateError);
  assert.equal(emptyRes.yearError, null);

  const badYear = validateInlineVehicle({
    type: 'motor',
    brand: 'Honda',
    model: 'Vario 160',
    year: '1970',
    licensePlate: 'B 1234 ABC',
    notes: '',
  });
  assert.equal(badYear.valid, false);
  assert.ok(badYear.yearError);

  const futureYear = validateInlineVehicle({
    type: 'mobil',
    brand: 'Toyota',
    model: 'Avanza',
    year: '2150',
    licensePlate: 'B 5678 DEF',
    notes: '',
  });
  assert.equal(futureYear.valid, false);
  assert.ok(futureYear.yearError);

  const validRes = validateInlineVehicle({
    type: 'motor',
    brand: 'Honda',
    model: 'Beat',
    year: '2022',
    licensePlate: 'B 9999 XYZ',
    notes: 'Hitam',
  });
  assert.equal(validRes.valid, true);
});

test('validateBookingStep2 menolak saat kategori kosong, keluhan kosong, kendaraan belum dipilih, atau WA tidak valid', () => {
  const base = {
    categoryKey: 'ban',
    hasGarageVehicles: true,
    selectedVehicleId: 'veh-1',
    useInlineVehicle: false,
    inlineVehicle: EMPTY_INLINE_VEHICLE,
    selectedSymptoms: ['flat_tire'],
    issueText: '',
    contactPhone: '081234567890',
  };

  const noCat = validateBookingStep2({ ...base, categoryKey: null });
  assert.equal(noCat.valid, false);
  assert.ok(noCat.categoryError);
  assert.equal(noCat.firstErrorMessage, noCat.categoryError);

  const noVehicle = validateBookingStep2({ ...base, selectedVehicleId: null });
  assert.equal(noVehicle.valid, false);
  assert.ok(noVehicle.vehicleError);

  const inlineEmpty = validateBookingStep2({
    ...base,
    hasGarageVehicles: false,
    selectedVehicleId: null,
    useInlineVehicle: true,
  });
  assert.equal(inlineEmpty.valid, false);
  assert.ok(inlineEmpty.inlineVehicleErrors.brandError);
  assert.ok(inlineEmpty.inlineVehicleErrors.modelError);
  assert.ok(inlineEmpty.inlineVehicleErrors.plateError);

  const noIssue = validateBookingStep2({ ...base, selectedSymptoms: [], issueText: 'abc' });
  assert.equal(noIssue.valid, false);
  assert.ok(noIssue.issueError);

  const badPhone = validateBookingStep2({ ...base, contactPhone: '0812' });
  assert.equal(badPhone.valid, false);
  assert.ok(badPhone.phoneError);
});

test('validateBookingStep2 meloloskan >=1 chip gejala tanpa teks bebas ATAU teks >=5 karakter tanpa chip', () => {
  const chipOnly = validateBookingStep2({
    categoryKey: 'aki',
    hasGarageVehicles: true,
    selectedVehicleId: 'veh-1',
    useInlineVehicle: false,
    inlineVehicle: EMPTY_INLINE_VEHICLE,
    selectedSymptoms: ['battery_electric'],
    issueText: '',
    contactPhone: '081234567890',
  });
  assert.equal(chipOnly.valid, true);
  assert.equal(chipOnly.firstErrorMessage, null);

  const textOnly = validateBookingStep2({
    categoryKey: 'montir',
    hasGarageVehicles: false,
    selectedVehicleId: null,
    useInlineVehicle: true,
    inlineVehicle: {
      type: 'mobil',
      brand: 'Toyota',
      model: 'Avanza',
      year: '',
      licensePlate: 'B 1234 DUM',
      notes: '',
    },
    selectedSymptoms: [],
    issueText: 'Rantai bunyi keras saat digas',
    contactPhone: '0812-3456-7890',
  });
  assert.equal(textOnly.valid, true);
});

test('composeSubmissionPayload menyusun deskripsi keluhan, gejala, dan patokan lokasi tanpa kehilangan data', () => {
  const withChipAndLandmark = composeSubmissionPayload({
    categoryLabel: 'Ban Bocor',
    selectedSymptomKeys: ['flat_tire'],
    issueText: '',
    address: 'Jl. Sudirman No. 10, Jakarta',
    landmark: 'Sebelah Indomaret',
  });
  assert.equal(withChipAndLandmark.symptoms, 'Ban bocor / kempes');
  assert.equal(withChipAndLandmark.issueDescription, 'Ban Bocor: Ban bocor / kempes');
  assert.ok(withChipAndLandmark.issueDescription.length >= 5);
  assert.equal(
    withChipAndLandmark.address,
    'Jl. Sudirman No. 10, Jakarta · Patokan: Sebelah Indomaret',
  );

  const shortNoteWithChip = composeSubmissionPayload({
    categoryLabel: 'Mogok / Mesin',
    selectedSymptomKeys: ['engine_dead'],
    issueText: 'mogo',
    address: '',
    landmark: 'Parkiran basement B2',
  });
  assert.equal(shortNoteWithChip.issueDescription, 'Mesin mati mendadak — mogo');
  assert.equal(shortNoteWithChip.address, 'Patokan: Parkiran basement B2');

  const textOnly = composeSubmissionPayload({
    categoryLabel: 'Servis Ringan',
    selectedSymptomKeys: [],
    issueText: 'Ganti oli dan cek rem depan',
    address: 'Jl. Thamrin No. 5',
    landmark: '',
  });
  assert.equal(textOnly.symptoms, null);
  assert.equal(textOnly.issueDescription, 'Ganti oli dan cek rem depan');
  assert.equal(textOnly.address, 'Jl. Thamrin No. 5');

  const emptyAddress = composeSubmissionPayload({
    categoryLabel: null,
    selectedSymptomKeys: ['out_of_fuel'],
    issueText: '',
    address: '   ',
    landmark: '   ',
  });
  assert.equal(emptyAddress.issueDescription, 'Kehabisan bensin');
  assert.equal(emptyAddress.address, null);
});
