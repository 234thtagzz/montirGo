import { RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { ConfirmSheet } from '@/components/ui/confirm-sheet';
import { Ionicons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { InvoiceAndPaymentSection } from '@/features/client/orders/invoice-and-payment-section';
import { LiveJourneyStepper } from '@/features/client/orders/live-journey-stepper';
import { OrderDetailsAndTimeline } from '@/features/client/orders/order-details-and-timeline';
import { OrderMapTracker } from '@/features/client/orders/order-map-tracker';
import { OrderReviewSection } from '@/features/client/orders/order-review-section';
import { QuoteApprovalCard } from '@/features/client/orders/quote-approval-card';
import { useClientOrder } from '@/features/client/orders/use-client-order';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatDateTime, formatIDR } from '@/utils/format';

function isMapModeStatus(status: string): boolean {
  return (
    status === 'requested' ||
    status === 'mechanic_assigned' ||
    status === 'mechanic_accepted' ||
    status === 'on_the_way'
  );
}

function resolveModeBTitle(
  status: string,
  quoteStatus: string | null | undefined,
): string {
  if (status === 'arrived') {
    if (quoteStatus === 'pending_approval') return 'Persetujuan Estimasi';
    if (quoteStatus === 'approved') return 'Perbaikan Berlangsung';
    if (quoteStatus === 'callout_only') return 'Biaya Panggil Saja';
    return 'Pemeriksaan Montir';
  }
  if (status === 'payment') return 'Pembayaran';
  if (status === 'paid') return 'Pesanan Selesai';
  if (status === 'cancelled') return 'Pesanan Dibatalkan';
  return 'Detail Pesanan';
}

export default function ClientOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const vm = useClientOrder(id);

  const goBackSafe = () => {
    if (vm.router.canGoBack()) vm.router.back();
    else vm.router.replace('/(client)/(tabs)');
  };

  if (vm.loading) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Detail Pesanan" />
        <LoadingState message="Memuat pesanan…" />
      </View>
    );
  }

  if (vm.error) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Detail Pesanan" />
        <ErrorState onRetry={vm.load} />
      </View>
    );
  }

  if (!vm.order) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Detail Pesanan" />
        <EmptyState
          icon="receipt-outline"
          message="Pesanan tidak ditemukan"
          hint="Pesanan mungkin sudah dihapus atau bukan milik akun ini."
          actionLabel="Kembali ke Beranda"
          onPressAction={() => vm.router.replace('/(client)/(tabs)')}
        />
      </View>
    );
  }

  const order = vm.order;
  const shortId = `#${order.id.slice(0, 8).toUpperCase()}`;

  const cancelSheet = (
    <ConfirmSheet
      visible={vm.cancelVisible}
      destructive
      loading={vm.cancelling}
      icon="close-circle-outline"
      title="Batalkan pesanan?"
      message="Montir tidak akan datang jika pesanan dibatalkan. Tindakan ini tidak bisa dibatalkan."
      confirmLabel="Ya, batalkan"
      cancelLabel="Tidak"
      onConfirm={() => void vm.doCancel()}
      onCancel={() => (vm.cancelling ? undefined : vm.setCancelVisible(false))}
    />
  );

  // Mode A: Peta Full-Screen + DraggableSheet (`requested` -> `mechanic_assigned` -> `mechanic_accepted` -> `on_the_way`).
  if (isMapModeStatus(order.status)) {
    return (
      <View style={styles.screen}>
        <OrderMapTracker
          order={order}
          assignedMechanic={vm.assignedMechanic}
          history={vm.history}
          analysis={vm.analysis}
          analysisError={vm.analysisError}
          analyzing={vm.analyzing}
          cancelling={vm.cancelling}
          csWhatsApp={vm.csWhatsApp}
          onBack={goBackSafe}
          onOpenCancel={() => vm.setCancelVisible(true)}
          onCallMechanic={() => void vm.callMechanic()}
          onChatMechanic={() => void vm.chatMechanic()}
          onRetryAnalysis={() => void vm.retryAnalysis()}
          onOpenComplaint={() =>
            vm.router.push({ pathname: '/(client)/complaints', params: { requestId: order.id } })
          }
          onAssignmentResolved={vm.handleAssignmentResolved}
          onRefreshAssignment={vm.refreshAssignment}
        />
        {cancelSheet}
      </View>
    );
  }

  // Mode B: Layar Penuh Bersih Tanpa Peta (`arrived` -> `payment` -> `paid` / `cancelled`).
  const cashSelected = order.status === 'payment' && order.payment_method === 'cash';
  const paidWithCash = order.status === 'paid' && vm.payment?.method === 'cash';
  const activeQuoteTotal =
    vm.invoiceItems
      .filter((item) => !item.voided_at)
      .reduce((sum, item) => sum + item.amount, 0) || order.callout_fee_amount;
  const paymentTotal = order.price_amount ?? vm.payment?.amount ?? order.callout_fee_amount;
  const showApproveFooter =
    order.status === 'arrived' && order.quote_status === 'pending_approval';
  const showPayFooter = order.status === 'payment' && !cashSelected;
  const hasStickyFooter = showApproveFooter || showPayFooter;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={resolveModeBTitle(order.status, order.quote_status)}
        subtitle={shortId}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: hasStickyFooter
              ? theme.spacing.xl
              : theme.spacing.xxxl + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={vm.refreshing}
            onRefresh={vm.refreshAll}
            tintColor={theme.colors.textBrand}
            colors={[theme.colors.textBrand]}
          />
        }
      >
        {order.status !== 'cancelled' ? (
          <Surface variant="default" padding="md" style={styles.journeyCard}>
            <LiveJourneyStepper
              status={order.status}
              calloutTier={order.callout_fee_tier}
              variant="compact"
            />
          </Surface>
        ) : null}

        {order.status === 'paid' ? (
          <Surface variant="default" padding="lg" style={styles.paidHero}>
            <View style={styles.paidIconCircle}>
              <Ionicons
                name="checkmark-circle"
                size={36}
                color={theme.colors.statusSuccessFg}
              />
            </View>
            <AppText variant="h2" align="center">
              Pembayaran Lunas
            </AppText>
            <AppText variant="display" tone="brand" align="center" tabular>
              {formatIDR(paymentTotal)}
            </AppText>
            <AppText variant="caption" tone="secondary" align="center">
              {paidWithCash ? 'Tunai ke Montir' : 'QRIS / E-Wallet (Xendit)'}
              {vm.payment?.paid_at ? ` · ${formatDateTime(vm.payment.paid_at)}` : ''}
            </AppText>
          </Surface>
        ) : null}

        {order.status === 'cancelled' ? (
          <Surface variant="default" padding="lg" style={styles.cancelledHero}>
            <View style={styles.cancelledIconCircle}>
              <Ionicons
                name="close-circle"
                size={34}
                color={theme.colors.statusDangerFg}
              />
            </View>
            <AppText variant="h2" align="center">
              Pesanan Dibatalkan
            </AppText>
            <AppText variant="caption" tone="secondary" align="center">
              Kamu bisa memanggil montir lagi kapan saja melalui Beranda.
            </AppText>
          </Surface>
        ) : null}

        <QuoteApprovalCard
          order={order}
          invoiceItems={vm.invoiceItems}
          quotePhotoUrls={vm.quotePhotoUrls}
          busyAction={vm.quoteBusy}
          onRequestRevision={vm.requestQuoteRevision}
          onAcceptCalloutOnly={vm.acceptCalloutOnly}
          onRetryPhoto={(path) => void vm.retryQuotePhoto(path)}
        />

        <InvoiceAndPaymentSection
          order={order}
          invoiceItems={vm.invoiceItems}
          payment={vm.payment}
          selectedMethod={vm.selectedPayMethod}
          cashSelected={cashSelected}
          paidWithCash={paidWithCash}
          paying={vm.paying}
          checkingPayment={vm.checkingPayment}
          onSelectMethod={vm.setSelectedPayMethod}
          onPayOnline={() => void vm.payOrder()}
          onManualCheckPayment={() => void vm.manualCheckPayment()}
        />

        <OrderReviewSection
          order={order}
          review={vm.review}
          rating={vm.reviewRating}
          comment={vm.reviewComment}
          reviewError={vm.reviewError}
          submitting={vm.submittingReview}
          onChangeRating={vm.setReviewRating}
          onChangeComment={vm.setReviewComment}
          onSubmitReview={() => void vm.sendReview()}
        />

        <OrderDetailsAndTimeline
          order={order}
          history={vm.history}
          analysis={vm.analysis}
          analysisError={vm.analysisError}
          analyzing={vm.analyzing}
          cancelling={vm.cancelling}
          onRetryAnalysis={() => void vm.retryAnalysis()}
          onOpenComplaint={() =>
            vm.router.push({ pathname: '/(client)/complaints', params: { requestId: order.id } })
          }
          onOpenCancel={() => vm.setCancelVisible(true)}
        />
      </ScrollView>

      {showApproveFooter ? (
        <StickyFooter>
          <Button
            label={`Setujui Estimasi · ${formatIDR(activeQuoteTotal)}`}
            variant="primary"
            size="cta"
            shape="pill"
            trailingIcon="checkmark"
            loading={vm.quoteBusy === 'approve'}
            disabled={vm.quoteBusy !== null}
            onPress={() => void vm.approveQuote()}
          />
        </StickyFooter>
      ) : showPayFooter ? (
        <StickyFooter>
          {vm.selectedPayMethod === 'online' ? (
            <Button
              label={`Bayar · ${formatIDR(paymentTotal)}`}
              variant="primary"
              size="cta"
              shape="pill"
              trailingIcon="arrow-forward"
              loading={vm.paying}
              disabled={vm.choosingCash}
              onPress={() => void vm.payOrder()}
            />
          ) : (
            <Button
              label={`Konfirmasi Bayar Tunai · ${formatIDR(paymentTotal)}`}
              variant="primary"
              size="cta"
              shape="pill"
              icon="cash-outline"
              loading={vm.choosingCash}
              disabled={vm.paying}
              onPress={() => vm.setCashVisible(true)}
            />
          )}
        </StickyFooter>
      ) : null}

      {cancelSheet}

      <ConfirmSheet
        visible={vm.cashVisible}
        loading={vm.choosingCash}
        icon="cash-outline"
        title="Bayar tunai ke montir?"
        message={`Siapkan uang tunai ${formatIDR(paymentTotal)} dan bayar langsung ke ${
          order.mechanic_name ?? 'montir'
        }. Pembayaran dicatat setelah montir mengonfirmasi.`}
        confirmLabel="Ya, bayar tunai"
        onConfirm={() => void vm.chooseCash()}
        onCancel={() => (vm.choosingCash ? undefined : vm.setCashVisible(false))}
      />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  content: {
    padding: theme.spacing.screenPadding,
    gap: theme.spacing.md,
  },
  journeyCard: {
    paddingVertical: theme.spacing.sm,
  },
  paidHero: {
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  paidIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.statusSuccessBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: theme.spacing.xxs,
  },
  cancelledHero: {
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  cancelledIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.statusDangerBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: theme.spacing.xxs,
  },
});
