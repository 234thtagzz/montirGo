import { useLocalSearchParams, useRouter } from 'expo-router';
import { LoadingState } from '@/components/ui/state';
import { BookingConfirmSheet } from '@/features/client/request/booking-confirm-sheet';
import { BookingStepDetails } from '@/features/client/request/booking-step-details';
import { BookingStepLocation } from '@/features/client/request/booking-step-location';
import { useNewRequest } from '@/features/client/request/use-new-request';

export default function NewServiceRequestScreen() {
  const params = useLocalSearchParams<{
    category?: string;
    vehicleId?: string;
    tier?: string;
    issue?: string;
  }>();
  const router = useRouter();
  const req = useNewRequest(params);

  if (req.sessionLoading) {
    return <LoadingState message="Menyiapkan permintaan bantuan..." />;
  }

  return (
    <>
      {req.step === 1 ? (
        <BookingStepLocation
          coords={req.coords}
          address={req.address}
          onChangeAddress={req.setAddress}
          landmark={req.landmark}
          onChangeLandmark={req.setLandmark}
          locating={req.locating}
          geocoding={req.geocoding}
          locationError={req.locationError}
          coordsError={req.coordsError}
          networkError={req.networkError}
          step1Submitted={req.step1Submitted}
          csWhatsApp={req.csWhatsApp}
          mapSyncNonce={req.mapSyncNonce}
          onBack={() => router.back()}
          onRecenterGps={() => void req.detectLocation()}
          onMapCenterChange={req.handleMapCenterChange}
          onContinue={req.goToStep2}
        />
      ) : (
        <BookingStepDetails
          address={req.address}
          landmark={req.landmark}
          coords={req.coords}
          draftRestored={req.draftRestored}
          categoryKey={req.categoryKey}
          onSelectCategory={req.selectCategory}
          vehicles={req.vehicles}
          vehicleId={req.vehicleId}
          selectedVehicle={req.selectedVehicle}
          useInlineVehicle={req.useInlineVehicle}
          inlineVehicle={req.inlineVehicle}
          photoBusy={req.photoBusy}
          pickedInlinePhoto={req.pickedInlinePhoto}
          onSelectVehicle={req.selectVehicle}
          onSetUseInlineVehicle={req.setUseInlineVehicle}
          onUpdateInlineVehicle={req.updateInlineVehicle}
          onAttachVehiclePhoto={() => void req.attachVehiclePhoto()}
          onPickInlinePhoto={() => void req.pickInlinePhoto()}
          onRemoveInlinePhoto={req.removeInlinePhoto}
          calloutTier={req.calloutTier}
          allowedTiers={req.allowedTiers}
          pricing={req.pricing}
          calloutAmount={req.calloutAmount}
          onSelectTier={req.selectCalloutTier}
          selectedSymptoms={req.selectedSymptoms}
          onToggleSymptom={req.toggleSymptom}
          issue={req.issue}
          onChangeIssue={req.setIssue}
          notes={req.notes}
          onChangeNotes={req.setNotes}
          contactPhone={req.contactPhone}
          onChangePhone={req.setPhone}
          step2Submitted={req.step2Submitted}
          validation={req.validation}
          networkError={req.networkError}
          submitting={req.submitting}
          onBackToStep1={req.backToStep1}
          onOpenConfirm={req.openConfirmReview}
        />
      )}

      <BookingConfirmSheet
        visible={req.confirmSheetOpen}
        submitting={req.submitting}
        address={req.address}
        landmark={req.landmark}
        coords={req.coords}
        category={req.activeCategory}
        selectedSymptoms={req.selectedSymptoms}
        issue={req.issue}
        notes={req.notes}
        contactPhone={req.contactPhone}
        useInlineVehicle={req.useInlineVehicle}
        selectedVehicle={req.selectedVehicle}
        inlineVehicle={req.inlineVehicle}
        calloutTier={req.calloutTier}
        calloutAmount={req.calloutAmount}
        onCancel={req.closeConfirmReview}
        onConfirm={() => void req.confirmAndSubmit()}
      />
    </>
  );
}
