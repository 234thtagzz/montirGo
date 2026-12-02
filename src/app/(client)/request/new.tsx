import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CustomIcon, type ServiceIconName } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { LoadingState } from '@/components/ui/state';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { AppText } from '@/components/ui/text';
import { SERVICE_CUSTOM_ICON } from '@/features/client/components/service-grid';
import { BookingMapHeader } from '@/features/client/request/booking-map-header';
import { BookingOptionStrip } from '@/features/client/request/booking-option-strip';
import { BookingSheets } from '@/features/client/request/booking-sheets';
import { TierSelectionList } from '@/features/client/request/tier-selection-list';
import { useNewRequest } from '@/features/client/request/use-new-request';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

export default function NewServiceRequestScreen() {
  const params = useLocalSearchParams<{
    category?: string;
    vehicleId?: string;
    tier?: string;
    issue?: string;
  }>();
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const req = useNewRequest(params);
  const maxSheetHeight = Math.round(windowHeight * 0.62);

  if (req.sessionLoading) {
    return <LoadingState message="Menyiapkan permintaan bantuan..." />;
  }

  const categoryIcon: ServiceIconName = SERVICE_CUSTOM_ICON[req.categoryKey] ?? 'montir';
  const presetIssue = req.activeCategory?.presetIssue ?? '';
  const hasCustomDetail = Boolean(
    req.symptoms.trim() ||
      req.notes.trim() ||
      (req.issue.trim() && req.issue.trim() !== presetIssue.trim()),
  );
  const hasDetailError = req.submitted && Boolean(req.issueError || req.phoneError);
  const hasSignalWarning = Boolean(
    req.locationError || req.networkError || (req.submitted && req.coordsError),
  );

  const inlineWarning = req.networkError
    ? {
        message: req.networkError,
        target: 'location' as const,
        focus: null,
      }
    : req.submitted && req.coordsError
      ? {
          message: req.coordsError,
          target: 'location' as const,
          focus: null,
        }
      : req.submitted && (req.issueError || req.phoneError)
        ? {
            message: req.issueError ?? req.phoneError ?? 'Lengkapi detail wajib.',
            target: 'detail' as const,
            focus: (req.issueError ? 'issue' : 'phone') as 'issue' | 'phone',
          }
        : null;

  return (
    <View style={styles.screen}>
      <BookingMapHeader
        coords={req.coords}
        address={req.address}
        locating={req.locating}
        geocoding={req.geocoding}
        locationError={req.locationError}
        mapSyncNonce={req.mapSyncNonce}
        onBack={() => router.back()}
        onPressLocationPill={() => req.openSheet('location')}
        onRecenterGps={() => void req.detectLocation()}
        onMapCenterChange={req.handleMapCenterChange}
      />

      <View style={[styles.sheetPanel, theme.elevation.sheet, { maxHeight: maxSheetHeight }]}>
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetContent}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerRow}>
            <CustomIcon
              name={categoryIcon}
              size={26}
              badge="squircle"
              badgeSize={40}
              badgeTone="brand"
            />
            <View style={styles.headerCopy}>
              <AppText variant="title" numberOfLines={1}>
                {req.activeCategory?.label ?? 'Butuh Montir'}
              </AppText>
              {req.draftRestored ? (
                <View style={styles.draftBadgeWrap}>
                  <Badge label="Draf dipulihkan" tone="info" size="sm" />
                </View>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ubah kategori keluhan"
              onPress={() => req.openSheet('category')}
              style={({ pressed }) => [styles.changeChip, pressed && styles.pressed]}
            >
              <AppText variant="label" tone="brand">
                Ubah
              </AppText>
              <Ionicons name="chevron-down" size={14} color={theme.colors.textBrand} />
            </Pressable>
          </View>

          <TierSelectionList
            calloutTier={req.calloutTier}
            pricing={req.pricing}
            onSelectTier={req.selectCalloutTier}
          />

          <BookingOptionStrip
            selectedVehicle={req.selectedVehicle}
            hasDetailError={hasDetailError}
            hasDetailContent={hasCustomDetail}
            hasSignalWarning={hasSignalWarning}
            onPressVehicle={() => req.openSheet('vehicle')}
            onPressDetail={() => req.openSheet('detail')}
            onPressLocationHelp={() => req.openSheet('location')}
          />

          {inlineWarning ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => req.openSheet(inlineWarning.target, inlineWarning.focus)}
              style={({ pressed }) => [styles.warningRow, pressed && styles.pressed]}
            >
              <Ionicons name="alert-circle" size={16} color={theme.colors.statusDangerFg} />
              <AppText variant="caption" tone="danger" style={styles.warningText}>
                {inlineWarning.message}
              </AppText>
              <Ionicons name="chevron-forward" size={15} color={theme.colors.statusDangerFg} />
            </Pressable>
          ) : null}
        </ScrollView>
      </View>

      <StickyFooter>
        <Button
          label={`Panggil Montir · ${formatIDR(req.calloutAmount)}`}
          variant="primary"
          size="cta"
          shape="pill"
          trailingIcon="arrow-forward"
          loading={req.submitting}
          disabled={req.submitting}
          onPress={() => void req.submit()}
        />
      </StickyFooter>

      <BookingSheets
        activeSheet={req.activeSheet}
        focusField={req.focusField}
        onClose={req.closeSheet}
        categoryKey={req.categoryKey}
        onSelectCategory={req.selectCategory}
        vehicles={req.vehicles}
        vehicleId={req.vehicleId}
        selectedVehicle={req.selectedVehicle}
        photoBusy={req.photoBusy}
        onSelectVehicle={req.selectVehicle}
        onAttachVehiclePhoto={() => void req.attachVehiclePhoto()}
        onAddVehicle={req.goAddVehicle}
        issue={req.issue}
        onChangeIssue={req.setIssue}
        symptoms={req.symptoms}
        onChangeSymptoms={req.setSymptoms}
        contactPhone={req.contactPhone}
        onChangePhone={req.setPhone}
        notes={req.notes}
        onChangeNotes={req.setNotes}
        issueError={req.issueError}
        phoneError={req.phoneError}
        submitted={req.submitted}
        coords={req.coords}
        address={req.address}
        onChangeAddress={req.setAddress}
        locating={req.locating}
        locationError={req.locationError}
        coordsError={req.coordsError}
        networkError={req.networkError}
        csWhatsApp={req.csWhatsApp}
        onDetectLocation={() => void req.detectLocation()}
      />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  sheetPanel: {
    flexShrink: 1,
    marginTop: -theme.radii.xl,
    borderTopLeftRadius: theme.radii.xl,
    borderTopRightRadius: theme.radii.xl,
    borderCurve: theme.components.sheet.borderCurve,
    backgroundColor: theme.colors.bgSurface,
    overflow: 'hidden' as const,
  },
  sheetScroll: {
    flexGrow: 0,
  },
  sheetContent: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  headerCopy: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.xs,
  },
  draftBadgeWrap: {
    alignSelf: 'center' as const,
  },
  changeChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xxs,
    minHeight: 36,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.brandSurfaceSubtle,
  },
  warningRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.statusDangerBg,
    borderWidth: 1,
    borderColor: theme.colors.statusDangerBorder,
  },
  warningText: {
    flex: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
