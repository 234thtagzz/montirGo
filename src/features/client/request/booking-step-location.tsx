import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import { Button } from '@/components/ui/button';
import { Ionicons } from '@/components/ui/icon';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import { BookingMapHeader } from '@/features/client/request/booking-map-header';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { openPhoneDialer, openWhatsApp } from '@/utils/whatsapp';

export interface BookingStepLocationProps {
  coords: { lat: number; lng: number } | null;
  address: string;
  onChangeAddress: (text: string) => void;
  landmark: string;
  onChangeLandmark: (text: string) => void;
  locating: boolean;
  geocoding: boolean;
  locationError: string | null;
  coordsError: string | null;
  networkError: string | null;
  step1Submitted: boolean;
  csWhatsApp: string | null;
  mapSyncNonce: number;
  onBack: () => void;
  onRecenterGps: () => void;
  onMapCenterChange: (coords: { lat: number; lng: number }) => void;
  onContinue: () => void;
}

/**
 * Langkah 1 dari 2 — Pastikan Lokasi:
 * Peta interaktif penuh di bagian atas + alamat lengkap terbaca utuh +
 * input patokan lokasi terpisah + jalur darurat CS.
 */
export function BookingStepLocation({
  coords,
  address,
  onChangeAddress,
  landmark,
  onChangeLandmark,
  locating,
  geocoding,
  locationError,
  coordsError,
  networkError,
  step1Submitted,
  csWhatsApp,
  mapSyncNonce,
  onBack,
  onRecenterGps,
  onMapCenterChange,
  onContinue,
}: BookingStepLocationProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const { showToast } = useToast();

  const [editingAddress, setEditingAddress] = useState(false);
  const [csExpanded, setCsExpanded] = useState(false);

  const issueMessage =
    networkError ?? locationError ?? (step1Submitted ? coordsError : null);
  const showCsPanel = Boolean(issueMessage) || csExpanded;
  const maxPanelHeight = Math.round(windowHeight * 0.48);

  const handleWhatsAppCs = async () => {
    const res = await openWhatsApp(
      csWhatsApp,
      `Halo CS MontirGo, saya butuh bantuan darurat.\nAlamat: ${address || '-'}\nPatokan: ${landmark || '-'}`,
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

  const resolvedAddressText = locating
    ? 'Mencari posisi GPS kamu…'
    : geocoding && !address.trim()
      ? 'Memperbarui nama jalan…'
      : address.trim()
        ? address.trim()
        : coords
          ? 'Geser pin atau ketuk Ubah alamat untuk menulis nama jalan.'
          : 'GPS belum aktif. Ketuk tombol lokasi di peta atau aktifkan izin lokasi.';

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <BookingMapHeader
        coords={coords}
        locating={locating}
        geocoding={geocoding}
        locationError={locationError}
        mapSyncNonce={mapSyncNonce}
        onBack={onBack}
        onRecenterGps={onRecenterGps}
        onMapCenterChange={onMapCenterChange}
        onPressFallbackAction={() => setEditingAddress(true)}
      />

      <View
        style={[
          styles.panel,
          theme.elevation.sheet,
          { maxHeight: maxPanelHeight },
        ]}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.panelContent}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.addressHeader}>
            <View style={styles.addressTitleRow}>
              <Ionicons
                name="location"
                size={16}
                color={theme.colors.textBrand}
              />
              <AppText variant="overline" tone="muted">
                LOKASI BANTUAN
              </AppText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                editingAddress ? 'Selesai ubah alamat' : 'Ubah alamat manual'
              }
              hitSlop={8}
              onPress={() => setEditingAddress((prev) => !prev)}
              style={({ pressed }) => [styles.editLink, pressed && styles.pressed]}
            >
              <AppText variant="label" tone="brand">
                {editingAddress ? 'Selesai' : 'Ubah alamat'}
              </AppText>
            </Pressable>
          </View>

          {editingAddress ? (
            <TextField
              variant="filled"
              value={address}
              onChangeText={onChangeAddress}
              placeholder="Contoh: Jl. Sudirman No. 10, Jakarta Pusat"
              leftIcon="map-outline"
              multiline
            />
          ) : (
            <View style={styles.addressBox}>
              <AppText variant="bodyStrong" tone="primary" numberOfLines={3}>
                {resolvedAddressText}
              </AppText>
              {coords ? (
                <AppText variant="caption" tone="muted" tabular>
                  {`Titik pin: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`}
                  {geocoding ? ' · memperbarui alamat…' : ''}
                </AppText>
              ) : null}
            </View>
          )}

          <TextField
            variant="filled"
            label="Patokan lokasi (opsional)"
            value={landmark}
            onChangeText={onChangeLandmark}
            placeholder="Contoh: Sebelah Indomaret, parkiran basement B2"
            leftIcon="navigate-outline"
          />

          {issueMessage ? (
            <Surface
              variant="outlined"
              padding="md"
              style={styles.warningBanner}
            >
              <Ionicons
                name="alert-circle"
                size={18}
                color={theme.colors.statusWarningFg}
              />
              <View style={styles.warningCopy}>
                <AppText variant="caption" tone="warning">
                  {issueMessage}
                </AppText>
              </View>
            </Surface>
          ) : null}

          {showCsPanel ? (
            <View style={styles.csSection}>
              <View style={styles.csHeader}>
                <AppText variant="caption" tone="secondary">
                  Bantuan darurat jika sinyal lemah atau GPS gagal
                </AppText>
                {!issueMessage ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tutup bantuan CS"
                    hitSlop={8}
                    onPress={() => setCsExpanded(false)}
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <AppText variant="caption" tone="brand">
                      Tutup
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.csRow}>
                <Button
                  label="WhatsApp CS"
                  variant="whatsapp"
                  size="compact"
                  shape="pill"
                  icon="logo-whatsapp"
                  onPress={() => void handleWhatsAppCs()}
                  style={styles.flexBtn}
                />
                <Button
                  label="Telepon CS"
                  variant="secondary"
                  size="compact"
                  shape="pill"
                  icon="call-outline"
                  onPress={() => void handleCallCs()}
                  style={styles.flexBtn}
                />
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sinyal lemah? Hubungi CS"
              hitSlop={8}
              onPress={() => setCsExpanded(true)}
              style={({ pressed }) => [styles.csToggle, pressed && styles.pressed]}
            >
              <Ionicons
                name="cellular-outline"
                size={15}
                color={theme.colors.textSecondary}
              />
              <AppText variant="caption" tone="secondary">
                Sinyal lemah atau GPS meleset?
              </AppText>
              <AppText variant="caption" tone="brand">
                Hubungi CS
              </AppText>
            </Pressable>
          )}
        </ScrollView>
      </View>

      <StickyFooter>
        <Button
          label="Gunakan Lokasi Ini"
          variant="primary"
          size="cta"
          shape="pill"
          trailingIcon="arrow-forward"
          onPress={onContinue}
        />
      </StickyFooter>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  panel: {
    flexShrink: 1,
    marginTop: -theme.radii.xl,
    borderTopLeftRadius: theme.radii.xl,
    borderTopRightRadius: theme.radii.xl,
    borderCurve: theme.components.sheet.borderCurve,
    backgroundColor: theme.colors.bgSurface,
    overflow: 'hidden' as const,
  },
  scroll: {
    flexGrow: 0,
  },
  panelContent: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  addressHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  addressTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  editLink: {
    minHeight: 32,
    justifyContent: 'center' as const,
    paddingHorizontal: theme.spacing.xs,
  },
  addressBox: {
    gap: theme.spacing.xxs,
  },
  warningBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.statusWarningBg,
    borderColor: theme.colors.statusWarningBorder,
  },
  warningCopy: {
    flex: 1,
  },
  csSection: {
    gap: theme.spacing.xs,
  },
  csHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  csRow: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  csToggle: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    minHeight: 32,
  },
  pressed: {
    opacity: 0.72,
  },
});
