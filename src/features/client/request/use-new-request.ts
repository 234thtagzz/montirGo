import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { useToast } from '@/components/ui/toast';
import {
  getPrewarmedClientData,
  setPrewarmedLocation,
  setPrewarmedPricing,
  setPrewarmedVehicles,
} from '@/features/client/prewarm';
import {
  clearRequestDraft,
  loadRequestDraft,
  saveRequestDraft,
} from '@/features/client/request-draft';
import {
  EMPTY_INLINE_VEHICLE,
  composeSubmissionPayload,
  getAllowedTiersForVehicleType,
  resolveCalloutTier,
  validateBookingStep2,
  validateStep1Location,
  type InlineVehicleDraft,
} from '@/features/client/request/booking-logic';
import {
  createServiceRequest,
  createVehicle,
  getCalloutFeeAmountForTier,
  getPlatformPricingAndSupport,
  listMyVehicles,
  updateVehiclePhoto,
  type CalloutFeeTier,
  type ClientVehicle,
  type PlatformPricingAndSupport,
} from '@/features/client/service';
import { analyzeRequest } from '@/features/service-request/ai';
import { getCategory } from '@/features/service-request/categories';
import {
  deleteVehiclePhoto,
  pickVehiclePhoto,
  uploadVehiclePhoto,
  type PickedVehiclePhoto,
} from '@/features/vehicles/photo';
import {
  getPrimaryVehicleId,
  sortVehiclesWithPrimary,
} from '@/features/vehicles/primary-storage';
import { useSessionUser } from '@/hooks/use-session-user';
import { getCsWhatsAppNumber } from '@/utils/whatsapp';

export type BookingStep = 1 | 2;

function normalizeTierParam(tier?: string): CalloutFeeTier | null {
  if (tier === 'motor' || tier === 'mobil' || tier === 'derek') return tier;
  return null;
}

export function useNewRequest(params: {
  category?: string;
  vehicleId?: string;
  tier?: string;
  issue?: string;
}) {
  const router = useRouter();
  const { user, loading: sessionLoading } = useSessionUser();
  const userId = user?.id;
  const { showToast } = useToast();

  const prewarm = getPrewarmedClientData();
  const initialCategory = params.category ? (getCategory(params.category) ?? null) : null;
  const explicitTier = normalizeTierParam(params.tier);
  const explicitIssue = params.issue?.trim() || '';
  const initialVehicle =
    prewarm.vehicles.find((v) => v.id === params.vehicleId) ??
    (prewarm.vehicles.length === 1 ? prewarm.vehicles[0] : null);
  const initialTier = resolveCalloutTier({
    currentTier: 'motor',
    vehicleType: initialVehicle?.type ?? null,
    categoryKey: initialCategory?.key ?? null,
    explicitTier: explicitTier ?? initialCategory?.defaultTier ?? null,
  });

  const [step, setStep] = useState<BookingStep>(1);
  const [confirmSheetOpen, setConfirmSheetOpen] = useState(false);

  const [categoryKey, setCategoryKey] = useState<string | null>(initialCategory?.key ?? null);
  const [calloutTier, setCalloutTier] = useState<CalloutFeeTier>(initialTier);
  const [pricing, setPricing] = useState<PlatformPricingAndSupport>(prewarm.pricing);

  const [vehicles, setVehicles] = useState<ClientVehicle[]>(prewarm.vehicles);
  const [vehiclesLoaded, setVehiclesLoaded] = useState(prewarm.vehicles.length > 0);
  const [vehicleId, setVehicleId] = useState<string | null>(
    params.vehicleId ?? (prewarm.vehicles.length === 1 ? prewarm.vehicles[0].id : null),
  );
  const [useInlineVehicle, setUseInlineVehicleState] = useState(
    prewarm.vehicles.length === 0 && !params.vehicleId,
  );
  const [inlineVehicle, setInlineVehicle] = useState<InlineVehicleDraft>({
    ...EMPTY_INLINE_VEHICLE,
  });
  const [pickedInlinePhoto, setPickedInlinePhoto] = useState<PickedVehiclePhoto | null>(null);

  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [issue, setIssue] = useState(explicitIssue);
  const [notes, setNotes] = useState('');
  const [phone, setPhone] = useState<string | null>(null);

  const [address, setAddress] = useState(prewarm.location?.address ?? '');
  const [landmark, setLandmark] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    prewarm.location
      ? { lat: prewarm.location.lat, lng: prewarm.location.lng }
      : null,
  );

  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const [step1Submitted, setStep1Submitted] = useState(false);
  const [step2Submitted, setStep2Submitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [mapSyncNonce, setMapSyncNonce] = useState(0);
  const [draftRestored, setDraftRestored] = useState(false);

  const draftLoadedRef = useRef(false);
  const hasInitialPrewarmCoordsRef = useRef(Boolean(prewarm.location));
  const userSelectedVehicleRef = useRef(Boolean(params.vehicleId));
  const userChoseInlineRef = useRef(false);
  const createdInlineVehicleIdRef = useRef<string | null>(null);
  const geocodeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geocodeSeqRef = useRef(0);

  const activeCategory = useMemo(
    () => (categoryKey ? (getCategory(categoryKey) ?? null) : null),
    [categoryKey],
  );
  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === vehicleId) ?? null,
    [vehicleId, vehicles],
  );
  const activeVehicleType = useInlineVehicle
    ? inlineVehicle.type
    : (selectedVehicle?.type ?? null);
  const allowedTiers = useMemo(
    () => getAllowedTiersForVehicleType(activeVehicleType),
    [activeVehicleType],
  );
  const contactPhone = phone ?? user?.phoneNumber ?? '';
  const calloutAmount = useMemo(
    () => getCalloutFeeAmountForTier(pricing, calloutTier),
    [pricing, calloutTier],
  );
  const csWhatsApp = useMemo(
    () => getCsWhatsAppNumber(pricing.cs_whatsapp_number),
    [pricing.cs_whatsapp_number],
  );

  const step1Validation = useMemo(() => validateStep1Location(coords), [coords]);
  const validation = useMemo(
    () =>
      validateBookingStep2({
        categoryKey,
        hasGarageVehicles: vehicles.length > 0,
        selectedVehicleId: vehicleId,
        useInlineVehicle,
        inlineVehicle,
        selectedSymptoms,
        issueText: issue,
        contactPhone,
      }),
    [
      categoryKey,
      vehicles.length,
      vehicleId,
      useInlineVehicle,
      inlineVehicle,
      selectedSymptoms,
      issue,
      contactPhone,
    ],
  );

  const loadContext = useCallback(async () => {
    const [vehiclesRes, pricingRes, primaryId] = await Promise.all([
      listMyVehicles().then(
        (value) => ({ ok: true as const, value }),
        () => ({ ok: false as const }),
      ),
      getPlatformPricingAndSupport().then(
        (value) => ({ ok: true as const, value }),
        () => ({ ok: false as const }),
      ),
      userId ? getPrimaryVehicleId(userId) : Promise.resolve(null),
    ]);

    if (vehiclesRes.ok) {
      const nextVehicles = sortVehiclesWithPrimary(vehiclesRes.value, primaryId);
      setVehicles(nextVehicles);
      setVehiclesLoaded(true);
      setPrewarmedVehicles(nextVehicles);

      if (nextVehicles.length === 0) {
        setUseInlineVehicleState(true);
        setVehicleId(null);
      } else if (!userChoseInlineRef.current) {
        setUseInlineVehicleState(false);
        const preferred =
          (params.vehicleId
            ? nextVehicles.find((v) => v.id === params.vehicleId)
            : null) ??
          (primaryId ? nextVehicles.find((v) => v.id === primaryId) : null) ??
          (nextVehicles.length === 1 ? nextVehicles[0] : nextVehicles[0]);
        if (!userSelectedVehicleRef.current && preferred) {
          setVehicleId((current) => current ?? preferred.id);
          setCalloutTier((current) =>
            resolveCalloutTier({
              currentTier: current,
              vehicleType: preferred.type,
              categoryKey,
              explicitTier,
            }),
          );
        } else if (preferred) {
          setVehicleId((current) => current ?? preferred.id);
        }
      }
    }

    if (pricingRes.ok) {
      setPricing(pricingRes.value);
      setPrewarmedPricing(pricingRes.value);
    }
  }, [userId, params.vehicleId, categoryKey, explicitTier]);

  useFocusEffect(
    useCallback(() => {
      void loadContext();
    }, [loadContext]),
  );

  // Tombol Back fisik Android: tutup popup dulu, lalu dari Langkah 2 kembali ke Langkah 1.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (confirmSheetOpen) {
        if (!submitting) setConfirmSheetOpen(false);
        return true;
      }
      if (step === 2) {
        if (!submitting) setStep(1);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step, confirmSheetOpen, submitting]);

  // Pulihkan draf offline v2 (TTL 2 jam, scoped per user) sekali saat user tersedia.
  useEffect(() => {
    if (!userId || draftLoadedRef.current) return;
    draftLoadedRef.current = true;
    let active = true;

    void loadRequestDraft(userId).then((draft) => {
      if (!active || !draft) return;
      const hasMeaningfulContent = Boolean(
        draft.issue.trim() ||
          draft.selectedSymptoms.length > 0 ||
          draft.landmark.trim() ||
          draft.notes.trim() ||
          draft.inlineVehicle.brand.trim() ||
          draft.inlineVehicle.model.trim() ||
          draft.inlineVehicle.licensePlate.trim(),
      );
      if (hasMeaningfulContent) {
        setDraftRestored(true);
      }

      if (!params.category && draft.categoryKey && getCategory(draft.categoryKey)) {
        setCategoryKey(draft.categoryKey);
      }
      if (!explicitIssue && draft.issue) {
        setIssue(draft.issue);
      }
      if (draft.selectedSymptoms.length > 0) {
        setSelectedSymptoms(draft.selectedSymptoms);
      }
      if (draft.address) {
        setAddress((prev) => prev || draft.address);
      }
      if (draft.landmark) {
        setLandmark((prev) => prev || draft.landmark);
      }
      if (draft.coords) {
        setCoords((prev) => prev ?? draft.coords);
        if (!hasInitialPrewarmCoordsRef.current) {
          setMapSyncNonce((n) => n + 1);
        }
      }
      if (draft.phone) setPhone(draft.phone);
      if (draft.notes) setNotes(draft.notes);

      if (!params.vehicleId) {
        if (draft.useInlineVehicle) {
          userChoseInlineRef.current = true;
          setUseInlineVehicleState(true);
          setInlineVehicle(draft.inlineVehicle);
          setCalloutTier(
            resolveCalloutTier({
              currentTier: draft.calloutTier,
              vehicleType: draft.inlineVehicle.type,
              categoryKey: params.category ?? draft.categoryKey,
              explicitTier,
            }),
          );
        } else if (draft.vehicleId) {
          userSelectedVehicleRef.current = true;
          setVehicleId(draft.vehicleId);
          setCalloutTier((current) =>
            resolveCalloutTier({
              currentTier: draft.calloutTier || current,
              vehicleType: null,
              categoryKey: params.category ?? draft.categoryKey,
              explicitTier,
            }),
          );
        }
      }
    });

    return () => {
      active = false;
    };
  }, [userId, params.category, params.vehicleId, explicitIssue, explicitTier]);

  // Simpan draf otomatis v2 dengan debounce 400ms agar aman saat sinyal putus-nyambung.
  useEffect(() => {
    if (!userId || submitting) return;
    const timer = setTimeout(() => {
      void saveRequestDraft(userId, {
        categoryKey,
        calloutTier,
        vehicleId,
        useInlineVehicle,
        inlineVehicle,
        selectedSymptoms,
        issue,
        address,
        landmark,
        coords,
        phone,
        notes,
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [
    userId,
    submitting,
    categoryKey,
    calloutTier,
    vehicleId,
    useInlineVehicle,
    inlineVehicle,
    selectedSymptoms,
    issue,
    address,
    landmark,
    coords,
    phone,
    notes,
  ]);

  useEffect(() => {
    return () => {
      if (geocodeTimerRef.current) {
        clearTimeout(geocodeTimerRef.current);
      }
    };
  }, []);

  const selectCategory = useCallback(
    (key: string) => {
      setCategoryKey(key);
      setCalloutTier((current) =>
        resolveCalloutTier({
          currentTier: current,
          vehicleType: activeVehicleType,
          categoryKey: key,
        }),
      );
    },
    [activeVehicleType],
  );

  const toggleSymptom = useCallback((key: string) => {
    setSelectedSymptoms((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    );
  }, []);

  const selectVehicle = useCallback(
    (nextId: string) => {
      userSelectedVehicleRef.current = true;
      userChoseInlineRef.current = false;
      createdInlineVehicleIdRef.current = null;
      setUseInlineVehicleState(false);
      setVehicleId(nextId);
      const found = vehicles.find((item) => item.id === nextId) ?? null;
      setCalloutTier((current) =>
        resolveCalloutTier({
          currentTier: current,
          vehicleType: found?.type ?? null,
          categoryKey,
        }),
      );
    },
    [vehicles, categoryKey],
  );

  const setUseInlineVehicle = useCallback(
    (next: boolean) => {
      userChoseInlineRef.current = next;
      setUseInlineVehicleState(next);
      const targetType = next
        ? inlineVehicle.type
        : (selectedVehicle?.type ?? null);
      setCalloutTier((current) =>
        resolveCalloutTier({
          currentTier: current,
          vehicleType: targetType,
          categoryKey,
        }),
      );
    },
    [inlineVehicle.type, selectedVehicle, categoryKey],
  );

  const updateInlineVehicle = useCallback(
    (patch: Partial<InlineVehicleDraft>) => {
      createdInlineVehicleIdRef.current = null;
      setInlineVehicle((current) => {
        const next = { ...current, ...patch };
        if (patch.type && patch.type !== current.type) {
          setCalloutTier((tier) =>
            resolveCalloutTier({
              currentTier: tier,
              vehicleType: patch.type ?? next.type,
              categoryKey,
            }),
          );
        }
        return next;
      });
    },
    [categoryKey],
  );

  const selectCalloutTier = useCallback(
    (tier: CalloutFeeTier) => {
      if (!allowedTiers.includes(tier)) return;
      setCalloutTier(tier);
    },
    [allowedTiers],
  );

  const attachVehiclePhoto = useCallback(async () => {
    if (!selectedVehicle || !userId || photoBusy) return;
    const vehicle = selectedVehicle;
    try {
      const picked = await pickVehiclePhoto();
      if (!picked) return;

      setPhotoBusy(true);
      const path = await uploadVehiclePhoto(userId, picked);
      try {
        await updateVehiclePhoto(vehicle.id, path);
      } catch (err) {
        await deleteVehiclePhoto(path);
        throw err;
      }

      setVehicles((current) =>
        current.map((item) =>
          item.id === vehicle.id ? { ...item, photo_url: path } : item,
        ),
      );
      if (vehicle.photo_url) await deleteVehiclePhoto(vehicle.photo_url);
      showToast({
        tone: 'success',
        title: 'Foto disimpan',
        message: 'Foto kendaraan siap dilihat oleh montir.',
      });
    } catch (err) {
      showToast({
        tone: 'danger',
        title: 'Gagal menambahkan foto',
        message: err instanceof Error ? err.message : 'Coba lagi beberapa saat lagi.',
      });
    } finally {
      setPhotoBusy(false);
    }
  }, [selectedVehicle, userId, photoBusy, showToast]);

  const pickInlinePhoto = useCallback(async () => {
    try {
      const picked = await pickVehiclePhoto();
      if (!picked) return;
      createdInlineVehicleIdRef.current = null;
      setPickedInlinePhoto(picked);
    } catch (err) {
      showToast({
        tone: 'danger',
        title: 'Gagal memilih foto',
        message: err instanceof Error ? err.message : 'Coba lagi beberapa saat lagi.',
      });
    }
  }, [showToast]);

  const removeInlinePhoto = useCallback(() => {
    createdInlineVehicleIdRef.current = null;
    setPickedInlinePhoto(null);
  }, []);

  const reverseGeocodeCoords = useCallback(
    async (lat: number, lng: number): Promise<string> => {
      if (Platform.OS === 'web') return '';
      try {
        const [place] = await Location.reverseGeocodeAsync({
          latitude: lat,
          longitude: lng,
        });
        if (!place) return '';
        return [place.street, place.district, place.city, place.region]
          .filter(Boolean)
          .join(', ');
      } catch {
        return '';
      }
    },
    [],
  );

  // Menggeser pin hanya memperbarui coords & address, TIDAK menyentuh landmark.
  const handleMapCenterChange = useCallback(
    (next: { lat: number; lng: number }) => {
      setCoords(next);
      setLocationError(null);
      if (geocodeTimerRef.current) {
        clearTimeout(geocodeTimerRef.current);
      }
      const seq = ++geocodeSeqRef.current;
      setGeocoding(true);
      geocodeTimerRef.current = setTimeout(() => {
        void reverseGeocodeCoords(next.lat, next.lng).then((resolved) => {
          if (seq !== geocodeSeqRef.current) return;
          setGeocoding(false);
          if (resolved) {
            setAddress(resolved);
            setPrewarmedLocation({
              lat: next.lat,
              lng: next.lng,
              address: resolved,
              updatedAt: Date.now(),
            });
          }
        });
      }, 500);
    },
    [reverseGeocodeCoords],
  );

  const detectLocation = useCallback(async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError(
          'Izin lokasi ditolak. Aktifkan GPS atau hubungi CS lewat tombol di bawah.',
        );
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      const nextCoords = { lat: latitude, lng: longitude };
      if (geocodeTimerRef.current) {
        clearTimeout(geocodeTimerRef.current);
      }
      geocodeSeqRef.current += 1;
      setGeocoding(false);
      setCoords(nextCoords);
      setMapSyncNonce((n) => n + 1);
      const resolved = await reverseGeocodeCoords(latitude, longitude);
      setPrewarmedLocation({
        lat: latitude,
        lng: longitude,
        address: resolved || address,
        updatedAt: Date.now(),
      });
      if (resolved) {
        setAddress(resolved);
      }
    } catch {
      setLocationError(
        'Sinyal GPS lemah. Isi patokan lokasi atau hubungi CS untuk bantuan cepat.',
      );
    } finally {
      setLocating(false);
    }
  }, [address, reverseGeocodeCoords]);

  const goToStep2 = useCallback(() => {
    setStep1Submitted(true);
    setNetworkError(null);
    if (!step1Validation.valid) {
      showToast({
        tone: 'warning',
        title: 'Lokasi belum siap',
        message:
          step1Validation.coordsError ??
          'Aktifkan GPS atau geser pin di peta terlebih dahulu.',
      });
      return;
    }
    setStep(2);
  }, [step1Validation, showToast]);

  const backToStep1 = useCallback(() => {
    setStep(1);
  }, []);

  const openConfirmReview = useCallback(() => {
    setStep2Submitted(true);
    setNetworkError(null);
    if (!validation.valid) {
      showToast({
        tone: 'warning',
        title: 'Lengkapi detail wajib',
        message: validation.firstErrorMessage ?? 'Periksa kembali data permintaan.',
      });
      return;
    }
    setConfirmSheetOpen(true);
  }, [validation, showToast]);

  const closeConfirmReview = useCallback(() => {
    if (submitting) return;
    setConfirmSheetOpen(false);
  }, [submitting]);

  const confirmAndSubmit = useCallback(async () => {
    if (submitting) return;
    setNetworkError(null);

    if (!userId) {
      setConfirmSheetOpen(false);
      showToast({
        tone: 'warning',
        title: 'Sesi berakhir',
        message: 'Silakan masuk kembali untuk mengirim permintaan.',
      });
      router.replace('/(auth)/login');
      return;
    }

    if (!coords || !step1Validation.valid) {
      setConfirmSheetOpen(false);
      setStep(1);
      showToast({
        tone: 'warning',
        title: 'Lokasi belum siap',
        message:
          step1Validation.coordsError ??
          'Geser pin di peta atau aktifkan GPS sebelum memanggil montir.',
      });
      return;
    }

    if (!validation.valid) {
      setConfirmSheetOpen(false);
      showToast({
        tone: 'warning',
        title: 'Lengkapi detail wajib',
        message: validation.firstErrorMessage ?? 'Periksa kembali detail pesanan.',
      });
      return;
    }

    setSubmitting(true);
    try {
      let effectiveVehicleId = vehicleId;

      if (useInlineVehicle) {
        if (createdInlineVehicleIdRef.current) {
          effectiveVehicleId = createdInlineVehicleIdRef.current;
        } else {
          let uploadedPhotoPath: string | null = null;
          if (pickedInlinePhoto) {
            uploadedPhotoPath = await uploadVehiclePhoto(userId, pickedInlinePhoto);
          }

          let created: ClientVehicle;
          try {
            const parsedYear = inlineVehicle.year.trim()
              ? Number(inlineVehicle.year.trim())
              : null;
            created = await createVehicle({
              type: inlineVehicle.type,
              brand: inlineVehicle.brand.trim(),
              model: inlineVehicle.model.trim(),
              year: parsedYear,
              license_plate: inlineVehicle.licensePlate.trim().toUpperCase(),
              notes: inlineVehicle.notes.trim() || null,
              photo_url: uploadedPhotoPath,
            });
          } catch (vehicleErr) {
            if (uploadedPhotoPath) {
              await deleteVehiclePhoto(uploadedPhotoPath);
            }
            throw vehicleErr;
          }

          // Bind segera agar retry setelah kegagalan jaringan tidak menduplikasi kendaraan di Garasi.
          createdInlineVehicleIdRef.current = created.id;
          effectiveVehicleId = created.id;
          userSelectedVehicleRef.current = true;
          userChoseInlineRef.current = false;
          setVehicles((current) => {
            const next = [created, ...current.filter((item) => item.id !== created.id)];
            setPrewarmedVehicles(next);
            return next;
          });
          setVehicleId(created.id);
          setUseInlineVehicleState(false);
          setPickedInlinePhoto(null);
        }
      }

      const payload = composeSubmissionPayload({
        categoryLabel: activeCategory?.label ?? null,
        selectedSymptomKeys: selectedSymptoms,
        issueText: issue,
        address,
        landmark,
      });

      const { id } = await createServiceRequest({
        clientId: userId,
        vehicleId: effectiveVehicleId,
        calloutFeeTier: calloutTier,
        issueDescription: payload.issueDescription,
        symptoms: payload.symptoms,
        lat: coords.lat,
        lng: coords.lng,
        address: payload.address,
        contactPhone,
        additionalNotes: notes.trim() || null,
      });

      await clearRequestDraft(userId);
      setConfirmSheetOpen(false);
      void analyzeRequest(id).catch(() => {});
      router.replace({ pathname: '/(client)/orders/[id]', params: { id } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim permintaan.';
      setNetworkError(msg);
      setConfirmSheetOpen(false);
      showToast({
        tone: 'danger',
        title: 'Gagal mengirim permintaan',
        message: msg,
      });
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    userId,
    coords,
    step1Validation,
    validation,
    vehicleId,
    useInlineVehicle,
    pickedInlinePhoto,
    inlineVehicle,
    activeCategory,
    selectedSymptoms,
    issue,
    address,
    landmark,
    calloutTier,
    contactPhone,
    notes,
    router,
    showToast,
  ]);

  return {
    sessionLoading,
    step,
    goToStep2,
    backToStep1,
    confirmSheetOpen,
    openConfirmReview,
    closeConfirmReview,
    confirmAndSubmit,
    categoryKey,
    activeCategory,
    selectCategory,
    calloutTier,
    allowedTiers,
    selectCalloutTier,
    pricing,
    calloutAmount,
    csWhatsApp,
    vehicles,
    vehiclesLoaded,
    vehicleId,
    selectedVehicle,
    selectVehicle,
    useInlineVehicle,
    setUseInlineVehicle,
    inlineVehicle,
    updateInlineVehicle,
    pickedInlinePhoto,
    pickInlinePhoto,
    removeInlinePhoto,
    attachVehiclePhoto,
    photoBusy,
    selectedSymptoms,
    toggleSymptom,
    issue,
    setIssue,
    notes,
    setNotes,
    contactPhone,
    setPhone,
    address,
    setAddress,
    landmark,
    setLandmark,
    coords,
    locating,
    geocoding,
    locationError,
    coordsError: step1Validation.coordsError,
    networkError,
    step1Submitted,
    step2Submitted,
    validation,
    submitting,
    mapSyncNonce,
    draftRestored,
    detectLocation,
    handleMapCenterChange,
  };
}
