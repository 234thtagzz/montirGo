import { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { Badge } from '@/components/ui/badge';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ConfirmSheet } from '@/components/ui/confirm-sheet';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import type { ClientOrder, InvoiceItemType, OrderInvoiceItem } from '@/features/client/types';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIDR } from '@/utils/format';

const ITEM_TYPE_LABEL: Record<InvoiceItemType, string> = {
  callout_fee: 'Biaya panggil',
  service: 'Jasa',
  parts: 'Suku cadang',
  addon: 'Tambahan',
};

function formatCountdown(expiresAt: string | null, now: number): string | null {
  if (!expiresAt || now <= 0) return null;
  const diff = Math.max(0, new Date(expiresAt).getTime() - now);
  if (diff === 0) return 'Batas waktu terlewati';
  const totalSec = Math.ceil(diff / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export interface QuoteApprovalCardProps {
  order: ClientOrder;
  invoiceItems: OrderInvoiceItem[];
  quotePhotoUrls: Record<string, string>;
  busyAction: null | 'approve' | 'request_revision' | 'callout_only';
  onRequestRevision: (note: string) => Promise<boolean>;
  onAcceptCalloutOnly: () => Promise<void>;
  onRetryPhoto: (path: string) => void;
}

/**
 * Mode B (`arrived`): Persetujuan Estimasi Digital bergaya struk modern.
 * Tombol utama `Setujui Estimasi` ditempatkan di StickyFooter layar `orders/[id]`,
 * sementara aksi sekunder (`Minta Revisi` & `Tolak · Biaya Panggil`) berada rapi di bawah rincian.
 */
export function QuoteApprovalCard({
  order,
  invoiceItems,
  quotePhotoUrls,
  busyAction,
  onRequestRevision,
  onAcceptCalloutOnly,
  onRetryPhoto,
}: QuoteApprovalCardProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const [reviseOpen, setReviseOpen] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');
  const [revisionTouched, setRevisionTouched] = useState(false);
  const [calloutConfirmOpen, setCalloutConfirmOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (order.quote_status !== 'pending_approval' || !order.quote_expires_at) return;
    const initTimer = setTimeout(() => setNow(Date.now()), 0);
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [order.quote_status, order.quote_expires_at]);

  if (order.status !== 'arrived') return null;

  const activeItems = invoiceItems.filter((item) => !item.voided_at);
  const totalAmount = activeItems.reduce((sum, item) => sum + item.amount, 0);
  const photoPaths = Array.from(
    new Set([
      ...(order.quote_photo_paths ?? []),
      ...activeItems.flatMap((item) => item.quote_photo_paths ?? []),
    ]),
  ).slice(0, 3);
  const countdown = formatCountdown(order.quote_expires_at, now);
  const revisionError =
    revisionNote.trim().length < 4 ? 'Tulis alasan revisi minimal 4 karakter.' : null;

  if (order.quote_status === 'draft') {
    return (
      <Surface variant="default" padding="lg" style={styles.card}>
        <View style={styles.topRow}>
          <Badge label="Pemeriksaan Awal" tone="info" icon="construct-outline" size="sm" />
          <AppText variant="caption" tone="muted" tabular>
            Biaya panggil {formatIDR(order.callout_fee_amount)}
          </AppText>
        </View>
        <AppText variant="h2">Montir sedang memeriksa kendaraanmu</AppText>
        <AppText variant="body" tone="secondary">
          Montir sedang mengecek kondisi kerusakan dan akan mengirim rincian estimasi ke layar ini untuk kamu setujui sebelum dikerjakan.
        </AppText>
        {order.quote_revision_note ? (
          <View style={styles.noteBox}>
            <AppText variant="overline" tone="warning">
              CATATAN REVISIMU
            </AppText>
            <AppText variant="body">{order.quote_revision_note}</AppText>
          </View>
        ) : null}
      </Surface>
    );
  }

  if (order.quote_status === 'callout_only') {
    return (
      <Surface variant="default" padding="lg" style={styles.card}>
        <View style={styles.topRow}>
          <Badge label="Biaya panggil saja" tone="neutral" icon="receipt-outline" />
          <AppText variant="h2" tabular>
            {formatIDR(order.callout_fee_amount)}
          </AppText>
        </View>
        <AppText variant="body" tone="secondary">
          Perbaikan lanjutan tidak dijalankan. Montir akan mengirim tagihan sebesar biaya panggil pasti untuk diselesaikan.
        </AppText>
      </Surface>
    );
  }

  if (order.quote_status === 'approved') {
    return (
      <Surface variant="default" padding="lg" style={styles.card}>
        <View style={styles.topRow}>
          <Badge label="Estimasi Disetujui" tone="success" icon="checkmark-circle-outline" />
          <AppText variant="h2" tone="brand" tabular>
            {formatIDR(totalAmount || order.callout_fee_amount)}
          </AppText>
        </View>
        <AppText variant="body" tone="secondary">
          Montir sedang mengerjakan perbaikan sesuai rincian yang sudah disetujui:
        </AppText>
        <ReceiptItemsList items={activeItems} />
      </Surface>
    );
  }

  // pending_approval
  return (
    <View style={styles.pendingWrap}>
      <Surface variant="default" padding="lg" style={styles.card}>
        <View style={styles.topRow}>
          <Badge label="Menunggu Persetujuan" tone="warning" icon="document-text-outline" size="sm" />
          {countdown ? (
            <Badge label={countdown} tone="warning" icon="time-outline" size="sm" />
          ) : null}
        </View>

        <View style={styles.headingCopy}>
          <AppText variant="h2">Setujui estimasi sebelum dikerjakan</AppText>
          <AppText variant="body" tone="secondary">
            Periksa rincian biaya jasa, suku cadang, dan bukti foto dari montir di bawah ini.
          </AppText>
        </View>

        <ReceiptItemsList items={activeItems} />

        <View style={styles.totalRow}>
          <AppText variant="label" tone="secondary">
            Total estimasi
          </AppText>
          <AppText variant="h1" tone="brand" tabular>
            {formatIDR(totalAmount || order.callout_fee_amount)}
          </AppText>
        </View>

        {photoPaths.length > 0 ? (
          <View style={styles.photosSection}>
            <HairlineDivider />
            <AppText variant="caption" tone="muted">
              Foto bukti kerusakan (ketuk untuk zoom layar penuh)
            </AppText>
            <View style={styles.photosRow}>
              {photoPaths.map((path) => {
                const url = quotePhotoUrls[path];
                return (
                  <Pressable
                    key={path}
                    accessibilityRole="button"
                    accessibilityLabel="Lihat foto bukti kerusakan"
                    onPress={() => {
                      if (url) setPreviewUrl(url);
                      else onRetryPhoto(path);
                    }}
                    style={({ pressed }) => [styles.photoThumbWrap, pressed && styles.pressed]}
                  >
                    {url ? (
                      <Image
                        source={{ uri: url }}
                        style={styles.photoThumb}
                        contentFit="cover"
                        transition={150}
                        onError={() => onRetryPhoto(path)}
                      />
                    ) : (
                      <View style={styles.photoFallback}>
                        <Ionicons name="image-outline" size={20} color={theme.colors.textMuted} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </Surface>

      <View style={styles.secondaryActions}>
        <Button
          label="Minta Revisi"
          icon="create-outline"
          variant="secondary"
          size="md"
          shape="pill"
          disabled={busyAction !== null}
          onPress={() => setReviseOpen(true)}
          style={styles.halfBtn}
        />
        <Button
          label="Tolak · Biaya Panggil"
          icon="close-circle-outline"
          variant="dangerSubtle"
          size="md"
          shape="pill"
          loading={busyAction === 'callout_only'}
          disabled={busyAction !== null}
          onPress={() => setCalloutConfirmOpen(true)}
          style={styles.halfBtn}
        />
      </View>

      <BottomSheet
        visible={reviseOpen}
        onClose={() => (busyAction === 'request_revision' ? undefined : setReviseOpen(false))}
        scrollable
        title="Minta Revisi Estimasi"
        subtitle="Tulis bagian pekerjaan atau suku cadang yang ingin disesuaikan sebelum montir memperbarui estimasi."
        footer={
          <Button
            label="Kirim Permintaan Revisi"
            icon="send-outline"
            variant="primary"
            size="cta"
            shape="pill"
            loading={busyAction === 'request_revision'}
            disabled={busyAction !== null}
            onPress={async () => {
              setRevisionTouched(true);
              if (revisionError) return;
              const ok = await onRequestRevision(revisionNote.trim());
              if (ok) {
                setRevisionNote('');
                setRevisionTouched(false);
                setReviseOpen(false);
              }
            }}
          />
        }
      >
        <TextField
          label="Alasan / catatan revisi"
          variant="filled"
          required
          multiline
          value={revisionNote}
          onChangeText={setRevisionNote}
          placeholder="Contoh: Cukup tambal ban dulu, penggantian kampas rem ditunda."
          error={revisionError}
          showError={revisionTouched}
        />
      </BottomSheet>

      <ConfirmSheet
        visible={calloutConfirmOpen}
        destructive
        loading={busyAction === 'callout_only'}
        icon="receipt-outline"
        title="Tolak perbaikan & bayar biaya panggil saja?"
        message={`Perbaikan lanjutan dibatalkan dan total tagihan dikunci sebesar biaya panggil pasti (${formatIDR(order.callout_fee_amount)}).`}
        confirmLabel="Ya, Biaya Panggil Saja"
        cancelLabel="Kembali"
        onConfirm={() => {
          setCalloutConfirmOpen(false);
          void onAcceptCalloutOnly();
        }}
        onCancel={() => setCalloutConfirmOpen(false)}
      />

      <Modal
        visible={Boolean(previewUrl)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUrl(null)}
      >
        <View style={styles.lightboxBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup foto"
            onPress={() => setPreviewUrl(null)}
            style={styles.lightboxClose}
          >
            <Ionicons name="close" size={24} color={theme.colors.textInverse} />
          </Pressable>
          {previewUrl ? (
            <Image
              source={{ uri: previewUrl }}
              style={styles.lightboxImage}
              contentFit="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function ReceiptItemsList({ items }: { items: OrderInvoiceItem[] }) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  if (items.length === 0) return null;

  return (
    <View style={styles.itemsList}>
      <HairlineDivider />
      {items.map((item) => {
        const label = ITEM_TYPE_LABEL[item.item_type] ?? 'Jasa';
        return (
          <View key={item.id}>
            <View style={styles.itemRow}>
              <View style={styles.itemLeft}>
                <View style={styles.itemTitleRow}>
                  {item.is_locked ? (
                    <Ionicons
                      name="lock-closed-outline"
                      size={14}
                      color={theme.colors.textBrand}
                    />
                  ) : null}
                  <AppText variant="bodyStrong" style={styles.flexCopy}>
                    {item.description}
                  </AppText>
                </View>
                <AppText variant="caption" tone="muted">
                  {label}
                  {item.is_locked ? ' · Biaya pasti terkunci' : ''}
                </AppText>
              </View>
              <AppText variant="bodyStrong" tabular>
                {formatIDR(item.amount)}
              </AppText>
            </View>
            <HairlineDivider />
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  pendingWrap: {
    gap: theme.spacing.md,
  },
  card: {
    gap: theme.spacing.md,
  },
  topRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
    flexWrap: 'wrap' as const,
  },
  headingCopy: {
    gap: theme.spacing.xxs,
  },
  noteBox: {
    backgroundColor: theme.colors.statusWarningBg,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: theme.spacing.xxs,
  },
  itemsList: {
    marginTop: theme.spacing.xs,
  },
  itemRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  itemLeft: {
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
    paddingTop: theme.spacing.xs,
  },
  photosSection: {
    gap: theme.spacing.sm,
  },
  photosRow: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
    flexWrap: 'wrap' as const,
  },
  photoThumbWrap: {
    width: 84,
    height: 84,
    borderRadius: theme.radii.md,
    overflow: 'hidden' as const,
    borderWidth: 1,
    borderColor: theme.colors.borderDefault,
  },
  photoThumb: {
    width: '100%' as const,
    height: '100%' as const,
  },
  photoFallback: {
    flex: 1,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  secondaryActions: {
    flexDirection: 'row' as const,
    gap: theme.spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: theme.colors.overlayScrim,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: theme.spacing.lg,
  },
  lightboxClose: {
    position: 'absolute' as const,
    top: 48,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.bgInverse,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    zIndex: 10,
  },
  lightboxImage: {
    width: '100%' as const,
    height: '80%' as const,
  },
  pressed: { opacity: 0.78 },
});
