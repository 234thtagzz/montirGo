import { Pressable, View } from 'react-native';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CustomIcon, type ReviewTagIconName } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import type { ClientOrder, ClientReview } from '@/features/client/types';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatDateTime } from '@/utils/format';

interface QuickPraiseTag {
  key: string;
  label: string;
  phrase: string;
  icon: ReviewTagIconName;
}

const PRAISE_TAGS: QuickPraiseTag[] = [
  { key: 'cepat', label: 'Cepat', phrase: 'Respon cepat', icon: 'tag-cepat' },
  { key: 'ramah', label: 'Ramah', phrase: 'Pelayanan ramah', icon: 'tag-ramah' },
  { key: 'harga', label: 'Harga Jelas', phrase: 'Harga jelas', icon: 'tag-harga-jelas' },
  { key: 'rapi', label: 'Rapi', phrase: 'Hasil kerja rapi', icon: 'tag-rapi' },
];

function toggleTagPhrase(current: string, phrase: string): string {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp(`(?:,\\s*)?${escaped}(?:,\\s*)?`, 'gi');
  if (matcher.test(current)) {
    return current
      .replace(matcher, ', ')
      .replace(/^\s*,\s*|\s*,\s*$/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  const trimmed = current.trim();
  if (!trimmed) return phrase;
  return /[,.\n]$/.test(trimmed) ? `${trimmed} ${phrase}` : `${trimmed}, ${phrase}`;
}

function hasTagPhrase(comment: string, phrase: string): boolean {
  return comment.toLowerCase().includes(phrase.toLowerCase());
}

export interface OrderReviewSectionProps {
  order: ClientOrder;
  review: ClientReview | null;
  rating: number;
  comment: string;
  reviewError: string | null;
  submitting: boolean;
  onChangeRating: (rating: number) => void;
  onChangeComment: (text: string) => void;
  onSubmitReview: () => void;
}

/**
 * Mode B (`paid`): Kartu Rating & Ulasan Montir dengan 4 Quick-Tag Pujian
 * memakai custom icon Soft 2.5D (`tag-cepat`, `tag-ramah`, `tag-harga-jelas`, `tag-rapi`).
 */
export function OrderReviewSection({
  order,
  review,
  rating,
  comment,
  reviewError,
  submitting,
  onChangeRating,
  onChangeComment,
  onSubmitReview,
}: OrderReviewSectionProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  if (order.status !== 'paid') return null;

  const isCalloutOnly = order.quote_status === 'callout_only';

  return (
    <View style={styles.wrap}>
      {review ? (
        <Surface variant="default" padding="lg" style={styles.card}>
          <View style={styles.reviewHeader}>
            <View style={styles.starsRow}>
              {Array.from({ length: 5 }).map((_, index) => (
                <Ionicons
                  key={index}
                  name={index < review.rating ? 'star' : 'star-outline'}
                  size={20}
                  color={theme.colors.statusWarningFg}
                />
              ))}
            </View>
            <AppText variant="caption" tone="muted">
              {formatDateTime(review.created_at)}
            </AppText>
          </View>

          {isCalloutOnly ? (
            <Badge label="Biaya panggil saja" tone="neutral" size="sm" />
          ) : null}

          {review.comment ? (
            <AppText variant="body">{review.comment}</AppText>
          ) : (
            <AppText variant="caption" tone="muted">
              Kamu tidak menulis komentar tambahan.
            </AppText>
          )}

          {review.mechanic_reply ? (
            <View style={styles.reviewReply}>
              <AppText variant="overline" tone="brand">
                BALASAN MONTIR
              </AppText>
              <AppText variant="body">{review.mechanic_reply}</AppText>
            </View>
          ) : null}
        </Surface>
      ) : (
        <Surface variant="default" padding="lg" style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.flexCopy}>
              <AppText variant="title">Beri nilai untuk {order.mechanic_name ?? 'montir'}</AppText>
              <AppText variant="caption" tone="secondary">
                Ketuk bintang & tag pujian di bawah untuk melengkapi ulasanmu.
              </AppText>
            </View>
            {isCalloutOnly ? (
              <Badge label="Biaya panggil saja" tone="neutral" size="sm" />
            ) : null}
          </View>

          <View style={styles.ratingPicker}>
            {Array.from({ length: 5 }).map((_, index) => {
              const value = index + 1;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`Beri ${value} bintang`}
                  hitSlop={6}
                  onPress={() => onChangeRating(value)}
                  style={({ pressed }) => [styles.starBtn, pressed && styles.pressed]}
                >
                  <Ionicons
                    name={value <= rating ? 'star' : 'star-outline'}
                    size={34}
                    color={theme.colors.statusWarningFg}
                  />
                </Pressable>
              );
            })}
          </View>

          {reviewError ? (
            <AppText variant="caption" tone="danger" style={styles.center}>
              {reviewError}
            </AppText>
          ) : null}

          <View style={styles.tagsWrap}>
            {PRAISE_TAGS.map((tag) => {
              const active = hasTagPhrase(comment, tag.phrase);
              return (
                <Pressable
                  key={tag.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Tag pujian: ${tag.label}`}
                  onPress={() => onChangeComment(toggleTagPhrase(comment, tag.phrase))}
                  style={({ pressed }) => [
                    styles.tagChip,
                    active && styles.tagChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <CustomIcon name={tag.icon} size={22} />
                  <AppText
                    variant="label"
                    tone={active ? 'brand' : 'primary'}
                    numberOfLines={1}
                  >
                    {tag.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <TextField
            variant="filled"
            value={comment}
            onChangeText={onChangeComment}
            placeholder="Tulis pengalamanmu lebih lanjut (opsional)"
            multiline
          />

          <Button
            label="Kirim Ulasan"
            icon="send-outline"
            variant="primary"
            size="cta"
            shape="pill"
            loading={submitting}
            onPress={onSubmitReview}
          />
        </Surface>
      )}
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
  topRow: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  flexCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  reviewHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  starsRow: {
    flexDirection: 'row' as const,
    gap: theme.spacing.xxs,
  },
  reviewReply: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: theme.spacing.xxs,
  },
  ratingPicker: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.sm,
  },
  starBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  tagsWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.xs,
  },
  tagChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    minHeight: 40,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    borderWidth: 1.5,
    borderColor: theme.colors.transparent,
  },
  tagChipActive: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderColor: theme.colors.brandBorderSubtle,
  },
  center: {
    textAlign: 'center' as const,
  },
  pressed: {
    opacity: 0.72,
  },
});
