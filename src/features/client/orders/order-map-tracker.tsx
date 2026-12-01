import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ConfirmSheet } from '@/components/ui/confirm-sheet';
import { type CustomIconName } from '@/components/ui/custom-icon';
import { DraggableSheet, type SnapPoint } from '@/components/ui/draggable-sheet';
import {
  FloatingMapButton,
  FloatingMapControls,
  FloatingMapPill,
} from '@/components/ui/floating-map-controls';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { ClientHomeMap } from '@/features/client/components/client-home-map';
import { LiveJourneyStepper } from '@/features/client/orders/live-journey-stepper';
import {
  getMechanicAssignmentProfile,
  listMechanicReviews,
  respondToAssignment,
  type AssignedOrderMechanic,
  type AssignmentDecision,
  type ClientOrder,
  type ClientReview,
  type MechanicAssignmentProfile,
  type OrderStatusEvent,
} from '@/features/client/service';
import {
  STALE_LOCATION_MS,
  useMechanicTracking,
} from '@/features/client/tracking/use-mechanic-tracking';
import { forgetWorkshopPhotoUrl, resolveWorkshopPhotoUrls } from '@/features/mechanic/photo';
import { formatSpecializations } from '@/features/mechanic/specializations';
import { TripMap } from '@/features/mechanic/components/trip/trip-map';
import {
  formatArrivalClock,
  formatDistance,
  formatDuration,
} from '@/features/mechanic/tracking/geo';
import { syncLiveOrderNotification } from '@/features/notifications/live-order-notification';
import type { AiAnalysis } from '@/features/service-request/ai';
import { AiAnalysisCard } from '@/features/service-request/components/ai-analysis-card';
import { getStatusMeta, isCancellable } from '@/features/service-request/status';
import { VehicleProfileCard } from '@/features/vehicles/components/vehicle-profile-card';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatDateTime, formatIDR } from '@/utils/format';
import { openPhoneDialer, openWhatsApp } from '@/utils/whatsapp';

const TIER_NAME: Record<string, string> = {
  motor: 'Motor',
  mobil: 'Mobil',
  derek: 'Derek / Towing',
};

function tierIconName(tier: ClientOrder['callout_fee_tier']): CustomIconName {
  if (tier === 'mobil') return 'tier-mobil';
  if (tier === 'derek') return 'tier-derek';
  return 'tier-motor';
}

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export interface OrderMapTrackerProps {
  order: ClientOrder;
  assignedMechanic: AssignedOrderMechanic | null;
  history: OrderStatusEvent[];
  analysis: AiAnalysis | null;
  analysisError: string | null;
  analyzing: boolean;
  cancelling: boolean;
  csWhatsApp: string | null;
  onBack: () => void;
  onOpenCancel: () => void;
  onCallMechanic: () => void;
  onChatMechanic: () => void;
  onRetryAnalysis: () => void;
  onOpenComplaint: () => void;
  onAssignmentResolved: (decision: AssignmentDecision) => Promise<void> | void;
  onRefreshAssignment: () => void;
}

/**
 * Mode A (`requested`, `mechanic_assigned`, `mechanic_accepted`, `on_the_way`):
 * Menggabungkan peta full-screen dan DraggableSheet ala Grab (`mapp-tracker.webp` + `Grab-Food-Tracking-.webp`).
 */
export function OrderMapTracker({
  order,
  assignedMechanic,
  history,
  analysis,
  analysisError,
  analyzing,
  cancelling,
  csWhatsApp,
  onBack,
  onOpenCancel,
  onCallMechanic,
  onChatMechanic,
  onRetryAnalysis,
  onOpenComplaint,
  onAssignmentResolved,
  onRefreshAssignment,
}: OrderMapTrackerProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [snapState, setSnapState] = useState<{
    status: ClientOrder['status'];
    index: number;
  }>({ status: order.status, index: 0 });
  const snapIndex = snapState.status === order.status ? snapState.index : 0;
  const [following, setFollowing] = useState(true);
  const [recenterToken, setRecenterToken] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  // State konfirmasi montir 5 menit (status `mechanic_assigned`).
  const isAssigned = order.status === 'mechanic_assigned';
  const isTrackingPhase =
    order.status === 'mechanic_accepted' || order.status === 'on_the_way';

  const [profile, setProfile] = useState<MechanicAssignmentProfile | null>(null);
  const [reviews, setReviews] = useState<ClientReview[]>([]);
  const [workshopPhotoUrl, setWorkshopPhotoUrl] = useState<string | null>(null);
  const photoRetried = useRef(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [responding, setResponding] = useState<AssignmentDecision | null>(null);
  const [confirmMode, setConfirmMode] = useState<'reject' | 'reject_and_cancel' | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const destination = useMemo(
    () =>
      order.lat != null && order.lng != null
        ? { latitude: order.lat, longitude: order.lng }
        : null,
    [order.lat, order.lng],
  );

  const tracking = useMechanicTracking({
    requestId: order.id,
    destination,
    enabled: isTrackingPhase,
    routeSnapshot: {
      polyline: order.route_polyline,
      distanceMeters: order.route_distance_m,
      durationSeconds: order.route_duration_s,
      updatedAt: order.route_updated_at,
    },
  });

  useEffect(() => {
    if (!isAssigned && !isTrackingPhase) return;
    const intervalMs = isAssigned ? 1000 : 10_000;
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [isAssigned, isTrackingPhase]);

  const loadAssignmentProfile = useCallback(async () => {
    if (!order.mechanic_id) return;
    photoRetried.current = false;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const [nextProfile, nextReviews] = await Promise.all([
        getMechanicAssignmentProfile(order.mechanic_id),
        listMechanicReviews(order.mechanic_id, 2).catch(() => []),
      ]);
      setProfile(nextProfile);
      setReviews(nextReviews);
      if (nextProfile?.workshop_photo) {
        const urls = await resolveWorkshopPhotoUrls([nextProfile.workshop_photo]);
        setWorkshopPhotoUrl(urls[nextProfile.workshop_photo] ?? null);
      } else {
        setWorkshopPhotoUrl(null);
      }
    } catch (e) {
      setProfileError(
        e instanceof Error
          ? e.message
          : 'Profil montir gagal dimuat. Periksa koneksi lalu coba lagi.',
      );
    } finally {
      setProfileLoading(false);
    }
  }, [order.mechanic_id]);

  useEffect(() => {
    if (!isAssigned || !order.mechanic_id) return;
    const start = setTimeout(() => {
      void loadAssignmentProfile();
    }, 0);
    return () => clearTimeout(start);
  }, [isAssigned, order.mechanic_id, loadAssignmentProfile]);

  const route = tracking.route;
  const arrivedAtPin = route != null && route.distanceMeters <= 0;
  const etaLabel = !route ? '—' : arrivedAtPin ? 'Tiba' : formatDuration(route.durationSeconds);
  const distanceLabel = route ? formatDistance(route.distanceMeters) : '—';
  const arrivalClock =
    route && !arrivedAtPin ? formatArrivalClock(route.durationSeconds) : null;
  const isStale =
    tracking.updatedAt != null && now - tracking.updatedAt > STALE_LOCATION_MS;

  // Perbarui notifikasi live order dengan ETA terbaru saat fase perjalanan.
  useEffect(() => {
    if (!isTrackingPhase) return;
    void syncLiveOrderNotification({
      requestId: order.id,
      status: order.status,
      quoteStatus: order.quote_status,
      mechanicName: assignedMechanic?.full_name ?? order.mechanic_name,
      vehiclePlate: assignedMechanic?.vehicle_plate,
      etaLabel,
      distanceLabel,
      priceAmount: order.price_amount,
    });
  }, [
    assignedMechanic?.full_name,
    assignedMechanic?.vehicle_plate,
    distanceLabel,
    etaLabel,
    isTrackingPhase,
    order.id,
    order.mechanic_name,
    order.price_amount,
    order.quote_status,
    order.status,
  ]);

  const collapsedHeight = useMemo(() => {
    if (isAssigned) return Math.round(windowHeight * 0.56);
    if (isTrackingPhase) return Math.min(346, Math.round(windowHeight * 0.48));
    return Math.min(238, Math.round(windowHeight * 0.36));
  }, [isAssigned, isTrackingPhase, windowHeight]);

  const sheetSnapPoints = useMemo<readonly SnapPoint[]>(() => {
    if (isAssigned) return [collapsedHeight, '84%'];
    if (isTrackingPhase) return [collapsedHeight, '78%'];
    return [collapsedHeight, '74%'];
  }, [collapsedHeight, isAssigned, isTrackingPhase]);

  const activeMapInset =
    snapIndex === 1 ? Math.round(windowHeight * 0.72) : collapsedHeight;

  const expiresAt = order.assignment_expires_at
    ? new Date(order.assignment_expires_at).getTime()
    : null;
  const rawRemainingMs = expiresAt == null ? null : Math.max(0, expiresAt - now);
  const remainingMs =
    rawRemainingMs == null ? null : Math.min(5 * 60 * 1000, rawRemainingMs);
  const assignmentExpired = remainingMs != null && remainingMs <= 0;

  const runAssignmentDecision = async (decision: AssignmentDecision) => {
    if (responding || assignmentExpired) return;
    setConfirmMode(null);
    setResponding(decision);
    try {
      await respondToAssignment(order.id, decision);
      await onAssignmentResolved(decision);
    } catch (e) {
      showToast({
        tone: 'danger',
        title: 'Gagal menyimpan keputusan',
        message: e instanceof Error ? e.message : 'Coba lagi.',
      });
      onRefreshAssignment();
    } finally {
      setResponding(null);
    }
  };

  const handleRecenter = () => {
    setFollowing(true);
    setRecenterToken((value) => value + 1);
  };

  const handleWhatsAppCs = async () => {
    const res = await openWhatsApp(
      csWhatsApp,
      `Halo CS MontirGo, saya butuh bantuan untuk pesanan #${order.id.slice(0, 8).toUpperCase()}.`,
    );
    if (!res.ok) {
      showToast({
        tone: 'warning',
        title: 'WhatsApp CS tidak tersedia',
        message: res.error ?? 'Gunakan tombol Telepon CS.',
      });
    }
  };

  const handleCallCs = async () => {
    const res = await openPhoneDialer(csWhatsApp);
    if (!res.ok) {
      showToast({
        tone: 'warning',
        title: 'Gagal membuka telepon',
        message: res.error ?? 'Nomor CS belum dikonfigurasi.',
      });
    }
  };

  const mechanicName =
    assignedMechanic?.full_name ??
    profile?.full_name ??
    order.mechanic_name ??
    'Montir MontirGo';
  const mechanicAvatar =
    assignedMechanic?.avatar_url ?? profile?.avatar_url ?? order.mechanic_avatar;
  const mechanicVehicleLabel =
    assignedMechanic?.vehicle_label?.trim() || profile?.vehicle_label?.trim() || null;
  const mechanicVehiclePlate =
    assignedMechanic?.vehicle_plate?.trim() || profile?.vehicle_plate?.trim() || null;
  const mechanicRating = Number(
    assignedMechanic?.rating_avg ?? profile?.rating_avg ?? 0,
  ).toFixed(1);
  const mechanicJobs = assignedMechanic?.total_jobs ?? profile?.total_jobs ?? 0;

  const specialization = useMemo(
    () => formatSpecializations(profile?.vehicle_specialization),
    [profile?.vehicle_specialization],
  );
  const skills = useMemo(
    () => (profile?.skills ?? []).filter(Boolean).join(' · '),
    [profile?.skills],
  );

  const hasVehicle = Boolean(
    order.vehicle_type ||
      order.vehicle_brand ||
      order.vehicle_model ||
      order.vehicle_plate ||
      order.vehicle_photo_url,
  );
  const tierLabel = TIER_NAME[order.callout_fee_tier] ?? 'Motor';
  const shortId = order.id.slice(0, 8).toUpperCase();

  const trackingTitle =
    order.status === 'mechanic_accepted'
      ? 'Montir bersiap berangkat'
      : arrivedAtPin
        ? 'Montir hampir tiba'
        : etaLabel !== '—'
          ? `Tiba ±${etaLabel}`
          : 'Montir menuju lokasimu';

  const trackingSubtitle =
    order.status === 'mechanic_accepted'
      ? `${mechanicName} menerima pesananmu`
      : tracking.waiting
        ? 'Menunggu posisi GPS montir…'
        : isStale
          ? `Sinyal montir terhenti sebentar · ${distanceLabel}`
          : route
            ? `${distanceLabel}${arrivalClock ? ` · Perkiraan tiba ${arrivalClock}` : ''}${
                route.estimated ? ' (estimasi)' : ''
              }`
            : 'Menghitung rute tercepat…';

  const showRecenterBtn =
    snapIndex === 0 && (!isTrackingPhase || !following);

  const assignmentFooter = isAssigned ? (
    assignmentExpired ? (
      <View style={styles.expiredBar}>
        <Ionicons name="time-outline" size={18} color={theme.colors.statusDangerFg} />
        <AppText variant="caption" tone="danger" style={styles.flexCopy}>
          Waktu konfirmasi habis. Pesanan kembali mencari montir.
        </AppText>
        <Button label="Muat Ulang" variant="secondary" size="compact" onPress={onRefreshAssignment} />
      </View>
    ) : (
      <View style={styles.assignFooter}>
        <Button
          label="Konfirmasi Montir"
          variant="primary"
          size="cta"
          shape="pill"
          trailingIcon="checkmark"
          loading={responding === 'accept'}
          disabled={profileLoading || !!profileError || !profile || responding !== null}
          onPress={() => void runAssignmentDecision('accept')}
        />
        <Button
          label="Cari Montir Lain"
          variant="outlineBrand"
          size="md"
          shape="pill"
          icon="refresh-outline"
          loading={responding === 'reject'}
          disabled={profileLoading || !!profileError || responding !== null}
          onPress={() => setConfirmMode('reject')}
        />
      </View>
    )
  ) : undefined;

  return (
    <View style={styles.screen}>
      {isTrackingPhase ? (
        <TripMap
          mechanic={tracking.position}
          heading={null}
          destination={destination}
          route={route}
          estimated={route?.estimated ?? false}
          mode="client"
          topInset={insets.top + 72}
          bottomInset={activeMapInset}
          recenterToken={recenterToken}
          onFollowChange={setFollowing}
        />
      ) : (
        <ClientHomeMap
          location={
            destination ? { lat: destination.latitude, lng: destination.longitude } : null
          }
          bottomInset={activeMapInset}
          recenterNonce={recenterToken}
        />
      )}

      <FloatingMapControls
        topLeft={
          <FloatingMapButton
            icon="arrow-back"
            accessibilityLabel="Kembali"
            onPress={onBack}
          />
        }
        topCenter={
          isTrackingPhase && tracking.routeLoading && tracking.position ? (
            <FloatingMapPill
              icon="navigate-outline"
              label="Menghitung rute…"
            />
          ) : undefined
        }
        topRight={
          <FloatingMapPill
            icon="shield-checkmark-outline"
            label="Bantuan"
            accessibilityLabel="Buka bantuan dan CS darurat"
            onPress={() => setHelpOpen(true)}
          />
        }
        bottomOffset={collapsedHeight + theme.spacing.md}
        bottomRight={
          showRecenterBtn ? (
            <FloatingMapButton
              icon="locate"
              accessibilityLabel="Pusatkan peta"
              onPress={handleRecenter}
            />
          ) : undefined
        }
      />

      <DraggableSheet
        snapPoints={sheetSnapPoints}
        initialSnapIndex={0}
        snapIndex={snapIndex}
        onSnapChange={(nextIndex) => setSnapState({ status: order.status, index: nextIndex })}
        footer={assignmentFooter}
        accessibilityLabel="Panel pelacakan dan progres pesanan"
      >
        <View style={styles.sheetBody}>
          {order.status === 'requested' ? (
            <>
              <LiveJourneyStepper
                status={order.status}
                calloutTier={order.callout_fee_tier}
                variant="sheet"
                title="Mencari montir terdekat…"
                subtitle="Permintaanmu diteruskan ke montir siaga di sekitarmu"
                customIcon="journey-searching"
              />

              <HairlineDivider />

              <View style={styles.summaryRow}>
                <View style={styles.summaryCopy}>
                  <AppText variant="label" tone="primary" numberOfLines={1} style={theme.tabularNums}>
                    {tierLabel} · Biaya panggil {formatIDR(order.callout_fee_amount)}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={2}>
                    {order.issue_description}
                  </AppText>
                </View>
                <Badge label={`#${shortId}`} tone="neutral" size="sm" />
              </View>
            </>
          ) : null}

          {isAssigned ? (
            <>
              <View style={styles.assignHeader}>
                <View style={styles.flexCopy}>
                  <AppText variant="overline" tone="brand">
                    MONTIR SIAP MEMBANTU
                  </AppText>
                  <AppText variant="h2">Konfirmasi Montir</AppText>
                </View>
                {remainingMs != null ? (
                  <Badge
                    label={assignmentExpired ? 'Kedaluwarsa' : formatRemaining(remainingMs)}
                    tone={assignmentExpired ? 'danger' : 'warning'}
                    icon="time-outline"
                    size="sm"
                  />
                ) : null}
              </View>

              <LiveJourneyStepper
                status={order.status}
                calloutTier={order.callout_fee_tier}
                variant="compact"
              />

              <HairlineDivider />

              {profileLoading ? (
                <View style={styles.stateBox}>
                  <ActivityIndicator color={theme.colors.textBrand} />
                  <AppText variant="caption" tone="secondary">
                    Memuat profil montir…
                  </AppText>
                </View>
              ) : profileError ? (
                <View style={styles.stateBox}>
                  <AppText variant="caption" tone="danger" align="center">
                    {profileError}
                  </AppText>
                  <Button
                    label="Muat Ulang Profil"
                    variant="secondary"
                    size="compact"
                    shape="pill"
                    onPress={() => void loadAssignmentProfile()}
                  />
                </View>
              ) : profile ? (
                <View style={styles.assignProfile}>
                  <View style={styles.mechanicIdentityRow}>
                    <Avatar name={mechanicName} uri={mechanicAvatar} size={48} />
                    <View style={styles.flexCopy}>
                      <View style={styles.nameRatingRow}>
                        <AppText variant="title" numberOfLines={1} style={styles.nameShrink}>
                          {mechanicName}
                        </AppText>
                        <Ionicons name="star" size={14} color={theme.colors.statusWarningFg} />
                        <AppText variant="label" tabular>
                          {mechanicRating}
                        </AppText>
                      </View>
                      <View style={styles.metaBadgeRow}>
                        {profile.is_verified ? (
                          <Badge
                            label="Terverifikasi"
                            tone="success"
                            icon="shield-checkmark"
                            size="sm"
                          />
                        ) : null}
                        <AppText variant="caption" tone="secondary" tabular>
                          {mechanicJobs} job · {profile.rating_count} ulasan
                        </AppText>
                      </View>
                    </View>
                    {mechanicVehiclePlate ? (
                      <View style={styles.plateBadge}>
                        <AppText variant="label" tone="inverse" tabular style={styles.plateText}>
                          {mechanicVehiclePlate}
                        </AppText>
                      </View>
                    ) : null}
                  </View>

                  {mechanicVehicleLabel ? (
                    <AppText variant="caption" tone="secondary">
                      Kendaraan: {mechanicVehicleLabel}
                    </AppText>
                  ) : null}

                  <HairlineDivider />

                  <View style={styles.assignDetails}>
                    {profile.workshop_name ? (
                      <InfoLine icon="business-outline" text={profile.workshop_name} />
                    ) : null}
                    {profile.experience_years ? (
                      <InfoLine
                        icon="briefcase-outline"
                        text={`Pengalaman ${profile.experience_years} tahun`}
                      />
                    ) : null}
                    {specialization ? (
                      <InfoLine icon="car-sport-outline" text={`Spesialis ${specialization}`} />
                    ) : null}
                    {skills ? <InfoLine icon="construct-outline" text={skills} /> : null}
                    {workshopPhotoUrl ? (
                      <Image
                        source={{ uri: workshopPhotoUrl }}
                        style={styles.workshopPhoto}
                        contentFit="cover"
                        transition={150}
                        onError={() => {
                          const path = profile.workshop_photo;
                          if (!path || photoRetried.current) {
                            setWorkshopPhotoUrl(null);
                            return;
                          }
                          photoRetried.current = true;
                          forgetWorkshopPhotoUrl(path);
                          void resolveWorkshopPhotoUrls([path])
                            .then((urls) => setWorkshopPhotoUrl(urls[path] ?? null))
                            .catch(() => setWorkshopPhotoUrl(null));
                        }}
                      />
                    ) : null}
                    {reviews.length > 0 ? (
                      <View style={styles.miniReview}>
                        <AppText variant="overline" tone="muted">
                          ULASAN TERBARU
                        </AppText>
                        <AppText variant="caption" tone="secondary" numberOfLines={2}>
                          &ldquo;{reviews[0].comment || 'Pelayanan memuaskan'}&rdquo;
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </>
          ) : null}

          {isTrackingPhase ? (
            <>
              <LiveJourneyStepper
                status={order.status}
                calloutTier={order.callout_fee_tier}
                variant="sheet"
                title={trackingTitle}
                subtitle={trackingSubtitle}
                customIcon={
                  order.status === 'mechanic_accepted'
                    ? 'journey-ready'
                    : tierIconName(order.callout_fee_tier)
                }
              />

              <HairlineDivider />

              <View style={styles.mechanicIdentityRow}>
                <Avatar name={mechanicName} uri={mechanicAvatar} size={46} />
                <View style={styles.flexCopy}>
                  <View style={styles.nameRatingRow}>
                    <AppText variant="title" numberOfLines={1} style={styles.nameShrink}>
                      {mechanicName}
                    </AppText>
                    <Ionicons name="star" size={14} color={theme.colors.statusWarningFg} />
                    <AppText variant="label" tabular>
                      {mechanicRating}
                    </AppText>
                  </View>
                  <AppText variant="caption" tone="secondary" numberOfLines={1}>
                    {mechanicVehicleLabel ??
                      assignedMechanic?.workshop_name ??
                      `${mechanicJobs} job selesai`}
                  </AppText>
                </View>

                {mechanicVehiclePlate ? (
                  <View style={styles.plateBadge}>
                    <AppText variant="label" tone="inverse" tabular style={styles.plateText}>
                      {mechanicVehiclePlate}
                    </AppText>
                  </View>
                ) : null}
              </View>

              <View style={styles.splitActions}>
                <Button
                  label="Telepon"
                  variant="secondary"
                  size="md"
                  shape="pill"
                  icon="call-outline"
                  onPress={onCallMechanic}
                  style={styles.splitBtn}
                />
                <Button
                  label="WhatsApp"
                  variant="whatsapp"
                  size="md"
                  shape="pill"
                  icon="logo-whatsapp"
                  onPress={onChatMechanic}
                  style={styles.splitBtn}
                />
              </View>
            </>
          ) : null}

          <View style={styles.expandedBlock}>
            <HairlineDivider />

            {hasVehicle ? (
              <VehicleProfileCard
                variant="compact"
                photo={order.vehicle_photo_url}
                type={order.vehicle_type}
                brand={order.vehicle_brand}
                model={order.vehicle_model}
                year={order.vehicle_year}
                plate={order.vehicle_plate}
              />
            ) : null}

            <View style={styles.metaList}>
              <InfoLine
                icon="alert-circle-outline"
                text={`Keluhan: ${order.issue_description}`}
              />
              <InfoLine
                icon="location-outline"
                text={order.address || 'Lokasi GPS terdeteksi'}
              />
              <InfoLine
                icon="receipt-outline"
                text={`Biaya panggil pasti (${tierLabel}): ${formatIDR(order.callout_fee_amount)}`}
              />
            </View>

            <AiAnalysisCard
              analysis={analysis}
              error={analysisError}
              retrying={analyzing}
              onRetry={onRetryAnalysis}
            />

            {history.length > 0 ? (
              <View style={styles.historyWrap}>
                <AppText variant="overline" tone="muted">
                  RIWAYAT STATUS
                </AppText>
                {history.slice(0, 4).map((event) => {
                  const evMeta = getStatusMeta(event.to_status);
                  return (
                    <View key={event.id} style={styles.historyRow}>
                      <View
                        style={[
                          styles.historyDot,
                          { backgroundColor: theme.tones[evMeta.tone].fg },
                        ]}
                      />
                      <AppText variant="caption" tone="primary" style={styles.flexCopy}>
                        {evMeta.label}
                      </AppText>
                      <AppText variant="caption" tone="muted" tabular>
                        {formatDateTime(event.created_at)}
                      </AppText>
                    </View>
                  );
                })}
              </View>
            ) : null}

            <View style={styles.footerLinks}>
              <Button
                label="Ajukan Keluhan"
                variant="ghost"
                size="compact"
                icon="shield-outline"
                onPress={onOpenComplaint}
                style={styles.splitBtn}
              />
              {isAssigned ? (
                <Button
                  label="Batalkan Pesanan"
                  variant="dangerSubtle"
                  size="compact"
                  icon="close-circle-outline"
                  disabled={responding !== null}
                  onPress={() => setConfirmMode('reject_and_cancel')}
                  style={styles.splitBtn}
                />
              ) : isCancellable(order.status) ? (
                <Button
                  label="Batalkan Pesanan"
                  variant="dangerSubtle"
                  size="compact"
                  icon="close-circle-outline"
                  loading={cancelling}
                  onPress={onOpenCancel}
                  style={styles.splitBtn}
                />
              ) : null}
            </View>
          </View>
        </View>
      </DraggableSheet>

      <BottomSheet
        visible={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Bantuan & CS Darurat"
        subtitle={`Butuh bantuan untuk pesanan #${shortId}? Hubungi tim MontirGo langsung.`}
      >
        <View style={styles.splitActions}>
          <Button
            label="WhatsApp CS"
            variant="whatsapp"
            size="md"
            shape="pill"
            icon="logo-whatsapp"
            onPress={() => void handleWhatsAppCs()}
            style={styles.splitBtn}
          />
          <Button
            label="Telepon CS"
            variant="secondary"
            size="md"
            shape="pill"
            icon="call-outline"
            onPress={() => void handleCallCs()}
            style={styles.splitBtn}
          />
        </View>
      </BottomSheet>

      <ConfirmSheet
        visible={confirmMode !== null}
        destructive={confirmMode === 'reject_and_cancel'}
        loading={responding === confirmMode}
        icon={confirmMode === 'reject_and_cancel' ? 'close-circle-outline' : 'refresh-outline'}
        title={
          confirmMode === 'reject_and_cancel'
            ? 'Tolak & batalkan pesanan?'
            : 'Cari montir lain?'
        }
        message={
          confirmMode === 'reject_and_cancel'
            ? 'Pesanan ini akan dibatalkan dan kamu dapat membuat pesanan baru kapan saja.'
            : 'Montir ini akan dilepas dan pesananmu kembali ditawarkan ke montir lain di sekitar.'
        }
        confirmLabel={
          confirmMode === 'reject_and_cancel' ? 'Ya, batalkan' : 'Ya, cari lain'
        }
        cancelLabel="Kembali"
        onConfirm={() => {
          if (confirmMode) void runAssignmentDecision(confirmMode);
        }}
        onCancel={() => (responding ? undefined : setConfirmMode(null))}
      />
    </View>
  );
}

function InfoLine({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.infoLine}>
      <Ionicons name={icon} size={15} color={theme.colors.textSecondary} />
      <AppText variant="caption" tone="secondary" style={styles.flexCopy}>
        {text}
      </AppText>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  sheetBody: {
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  flexCopy: {
    flex: 1,
  },
  summaryRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  summaryCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  assignHeader: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  assignFooter: {
    gap: theme.spacing.sm,
  },
  expiredBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  stateBox: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  assignProfile: {
    gap: theme.spacing.sm,
  },
  mechanicIdentityRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  nameRatingRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  nameShrink: {
    flexShrink: 1,
  },
  metaBadgeRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    flexWrap: 'wrap' as const,
  },
  plateBadge: {
    backgroundColor: theme.colors.bgInverse,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.sm,
    borderCurve: theme.components.card.borderCurve,
  },
  plateText: {
    letterSpacing: 0.5,
  },
  assignDetails: {
    gap: theme.spacing.xs,
  },
  workshopPhoto: {
    width: '100%' as const,
    height: 120,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.xs,
  },
  miniReview: {
    paddingTop: theme.spacing.xs,
    gap: theme.spacing.xxs,
  },
  splitActions: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  splitBtn: {
    flex: 1,
  },
  expandedBlock: {
    gap: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  metaList: {
    gap: theme.spacing.xs,
  },
  infoLine: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.xs,
  },
  historyWrap: {
    gap: theme.spacing.xs,
  },
  historyRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  historyDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  footerLinks: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
});
