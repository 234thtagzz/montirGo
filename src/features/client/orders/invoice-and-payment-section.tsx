import { View } from 'react-native';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider, ListRow } from '@/components/ui/list-row';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import type { ClientOrder, InvoiceItemType, OrderInvoiceItem } from '@/features/client/types';
import type { OrderPayment } from '@/features/finance/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatDateTime, formatIDR } from '@/utils/format';

const ITEM_TYPE_LABEL: Record<InvoiceItemType, string> = {
  callout_fee: 'Biaya panggil',
  service: 'Jasa',
  parts: 'Suku cadang',
  addon: 'Tambahan',
};

export interface InvoiceAndPaymentSectionProps {
  order: ClientOrder;
  invoiceItems: OrderInvoiceItem[];
  payment: OrderPayment | null;
  selectedMethod: 'online' | 'cash';
  cashSelected: boolean;
  paidWithCash: boolean;
  paying: boolean;
  checkingPayment: boolean;
  onSelectMethod: (method: 'online' | 'cash') => void;
  onPayOnline: () => void;
  onManualCheckPayment: () => void;
}

/**
 * Mode B (`payment` & `paid`): Rincian struk modern dan pemilihan metode bayar
 * ala Grab/Gojek (QRIS/E-Wallet vs Tunai) dengan CTA utama berada di StickyFooter.
 */
export function InvoiceAndPaymentSection({
  order,
  invoiceItems,
  payment,
  selectedMethod,
  cashSelected,
  paidWithCash,
  paying,
  checkingPayment,
  onSelectMethod,
  onPayOnline,
  onManualCheckPayment,
}: InvoiceAndPaymentSectionProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  if (order.status !== 'payment' && order.status !== 'paid') return null;

  const isCalloutOnly = order.quote_status === 'callout_only';
  const totalAmount = order.price_amount ?? payment?.amount ?? order.callout_fee_amount;

  return (
    <View style={styles.wrap}>
      <Surface variant="default" padding="lg" style={styles.card}>
        <View style={styles.headerRow}>
          <AppText variant="title">Rincian tagihan</AppText>
          {isCalloutOnly ? (
            <Badge label="Biaya panggil saja" tone="neutral" size="sm" />
          ) : (
            <Badge
              label={
                order.status === 'paid'
                  ? 'Lunas'
                  : cashSelected
                    ? 'Menunggu konfirmasi tunai'
                    : 'Menunggu pembayaran'
              }
              tone={order.status === 'paid' ? 'success' : 'warning'}
              size="sm"
            />
          )}
        </View>

        {isCalloutOnly ? (
          <View style={styles.calloutOnlyNote}>
            <Ionicons name="receipt-outline" size={16} color={theme.colors.textSecondary} />
            <AppText variant="caption" tone="secondary" style={styles.flexCopy}>
              Tagihan dikunci ke Biaya Panggil Pasti (tanpa perbaikan lanjutan).
            </AppText>
          </View>
        ) : null}

        {invoiceItems.length > 0 ? (
          <View>
            <HairlineDivider />
            {invoiceItems.map((item) => (
              <View key={item.id}>
                <View style={styles.invoiceRow}>
                  <View style={styles.itemCopy}>
                    <View style={styles.itemTitleRow}>
                      {item.is_locked ? (
                        <Ionicons
                          name="lock-closed-outline"
                          size={14}
                          color={theme.colors.textBrand}
                        />
                      ) : null}
                      <AppText variant="body" style={styles.flexCopy}>
                        {item.description}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="muted">
                      {ITEM_TYPE_LABEL[item.item_type] ?? 'Jasa'}
                      {item.is_locked ? ' · Terkunci' : ''}
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong" tabular>
                    {formatIDR(item.amount)}
                  </AppText>
                </View>
                <HairlineDivider />
              </View>
            ))}
          </View>
        ) : (
          <HairlineDivider />
        )}

        <View style={styles.totalRow}>
          <AppText variant="label" tone="secondary">
            Total dibayar
          </AppText>
          <AppText variant="h1" tone={order.status === 'paid' ? 'primary' : 'brand'} tabular>
            {formatIDR(totalAmount)}
          </AppText>
        </View>

        {order.status === 'paid' ? (
          <View style={styles.paidRow}>
            <Ionicons name="checkmark-circle" size={18} color={theme.colors.statusSuccessFg} />
            <AppText variant="caption" tone="success" style={styles.flexCopy}>
              {paidWithCash ? 'Dibayar tunai ke montir' : 'Pembayaran online terverifikasi'}
              {payment?.paid_at ? ` · ${formatDateTime(payment.paid_at)}` : ''}
            </AppText>
          </View>
        ) : null}
      </Surface>

      {order.status === 'payment' ? (
        cashSelected ? (
          <Surface variant="default" padding="lg" style={styles.card}>
            <View style={styles.cashHeader}>
              <Ionicons name="cash-outline" size={20} color={theme.colors.statusWarningFg} />
              <AppText variant="title" tone="warning" style={styles.flexCopy}>
                Bayar tunai langsung ke montir
              </AppText>
            </View>
            <AppText variant="body" tone="secondary">
              Siapkan uang tunai{' '}
              <AppText variant="bodyStrong" tabular>
                {formatIDR(totalAmount)}
              </AppText>{' '}
              untuk diserahkan ke {order.mechanic_name ?? 'montir'}. Pesanan otomatis selesai begitu montir mengonfirmasi pembayaran.
            </AppText>
            <Button
              label="Ganti ke QRIS / E-Wallet"
              icon="qr-code-outline"
              variant="outlineBrand"
              size="md"
              shape="pill"
              loading={paying}
              onPress={onPayOnline}
            />
          </Surface>
        ) : (
          <Surface variant="default" padding="lg" style={styles.card}>
            <View style={styles.methodHeader}>
              <AppText variant="title">Pilih metode pembayaran</AppText>
              <AppText variant="caption" tone="secondary">
                Pilih QRIS/E-Wallet Xendit atau bayar tunai di lokasi.
              </AppText>
            </View>

            <View style={styles.methodList}>
              <ListRow
                title="QRIS / E-Wallet (Xendit)"
                subtitle="GoPay, OVO, DANA, ShopeePay, QRIS instan"
                customIcon="pay-qris"
                customIconSize={38}
                selected={selectedMethod === 'online'}
                showChevron={false}
                showDivider={selectedMethod !== 'online' && selectedMethod !== 'cash'}
                onPress={() => onSelectMethod('online')}
                style={[styles.methodRow, selectedMethod !== 'online' && styles.methodRowIdle]}
              />
              <ListRow
                title="Tunai ke Montir"
                subtitle="Bayar langsung dengan uang tunai di lokasi"
                customIcon="pay-cash"
                customIconSize={38}
                selected={selectedMethod === 'cash'}
                showChevron={false}
                onPress={() => onSelectMethod('cash')}
                style={[styles.methodRow, selectedMethod !== 'cash' && styles.methodRowIdle]}
              />
            </View>

            {payment?.expires_at ? (
              <View style={styles.metaRow}>
                <Ionicons name="time-outline" size={14} color={theme.colors.textMuted} />
                <AppText variant="caption" tone="muted">
                  Sesi Xendit aktif hingga {formatDateTime(payment.expires_at)}
                </AppText>
              </View>
            ) : null}

            {payment?.payment_session_id ? (
              <Button
                label="Cek Status Pembayaran"
                icon="refresh-outline"
                variant="secondary"
                size="md"
                shape="pill"
                loading={checkingPayment}
                disabled={paying}
                onPress={onManualCheckPayment}
              />
            ) : null}
          </Surface>
        )
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  wrap: {
    gap: theme.spacing.md,
  },
  card: {
    gap: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
    flexWrap: 'wrap' as const,
  },
  calloutOnlyNote: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm,
  },
  invoiceRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  itemCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  itemTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  flexCopy: {
    flex: 1,
  },
  totalRow: {
    flexDirection: 'row' as const,
    alignItems: 'baseline' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  paidRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.statusSuccessBg,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm,
  },
  cashHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  methodHeader: {
    gap: theme.spacing.xxs,
  },
  methodList: {
    gap: theme.spacing.xs,
  },
  methodRow: {
    paddingHorizontal: theme.spacing.sm,
  },
  methodRowIdle: {
    borderWidth: 1.5,
    borderColor: theme.colors.transparent,
  },
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
});
