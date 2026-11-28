import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { CustomIcon, type CustomIconName } from '@/components/ui/custom-icon';
import { Ionicons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme, type SemanticTone } from '@/theme';

export interface HairlineDividerProps {
  insetLeft?: number;
  insetRight?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Garis pemisah tipis setebal 1px fisik untuk daftar bersih ala native mobile (tanpa kotak berat).
 */
export function HairlineDivider({
  insetLeft = 0,
  insetRight = 0,
  style,
}: HairlineDividerProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.divider,
        insetLeft > 0 ? { marginLeft: insetLeft } : null,
        insetRight > 0 ? { marginRight: insetRight } : null,
        style,
      ]}
    />
  );
}

export interface ListRowProps {
  title: string;
  subtitle?: string;
  meta?: string;
  /** Nilai kanan (mis. harga pasti atau ringkasan status). */
  value?: string;
  valueTabular?: boolean;
  /** Ikon sistem Ionicons di sisi kiri. */
  icon?: IconName;
  iconTone?: 'brand' | 'neutral' | SemanticTone;
  /** Custom icon Soft 2.5D di sisi kiri (mis. pilihan armada / metode bayar). */
  customIcon?: CustomIconName;
  customIconSize?: number;
  /** Slot kiri bebas (mis. Avatar atau thumbnail). */
  leading?: ReactNode;
  /** Slot kanan bebas (mis. Switch, Badge, atau harga terformat). */
  trailing?: ReactNode;
  /** Tampilkan panah chevron kanan saat baris dapat ditekan. */
  showChevron?: boolean;
  /** Sorotan lembut ala kartu terpilih Grab. */
  selected?: boolean;
  /** Tambahkan HairlineDivider di bawah baris. */
  showDivider?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Baris daftar datar khas mobile app (Grab/Gojek/Uber) tanpa border kotak berulang.
 */
export function ListRow({
  title,
  subtitle,
  meta,
  value,
  valueTabular = false,
  icon,
  iconTone = 'brand',
  customIcon,
  customIconSize = 36,
  leading,
  trailing,
  showChevron,
  selected = false,
  showDivider = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  style,
}: ListRowProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const shouldShowChevron = showChevron ?? (Boolean(onPress) && !trailing);

  const iconPalette =
    iconTone === 'brand'
      ? { bg: theme.colors.brandSurfaceSubtle, fg: theme.colors.textBrand }
      : iconTone === 'neutral'
        ? { bg: theme.colors.bgSurfaceSubtle, fg: theme.colors.textSecondary }
        : { bg: theme.tones[iconTone].bg, fg: theme.tones[iconTone].fg };

  const hasLeading = Boolean(leading || customIcon || icon);

  const body = (
    <View style={styles.inner}>
      {leading ? (
        <View style={styles.leadingWrap}>{leading}</View>
      ) : customIcon ? (
        <View style={styles.leadingWrap}>
          <CustomIcon name={customIcon} size={customIconSize} />
        </View>
      ) : icon ? (
        <View style={[styles.iconTile, { backgroundColor: iconPalette.bg }]}>
          <Ionicons name={icon} size={20} color={iconPalette.fg} />
        </View>
      ) : null}

      <View style={styles.copy}>
        <AppText variant="bodyStrong" tone="primary" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
        {meta ? (
          <AppText variant="overline" tone="muted" numberOfLines={1}>
            {meta}
          </AppText>
        ) : null}
      </View>

      {value || trailing || shouldShowChevron ? (
        <View style={styles.trailing}>
          {value ? (
            <AppText
              variant="bodyStrong"
              tone={selected ? 'brand' : 'primary'}
              tabular={valueTabular}
              numberOfLines={1}
            >
              {value}
            </AppText>
          ) : null}
          {trailing}
          {shouldShowChevron ? (
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <View>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? title}
          accessibilityState={{ disabled, selected }}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [
            styles.row,
            selected && styles.rowSelected,
            pressed && !disabled && styles.rowPressed,
            disabled && styles.rowDisabled,
            style,
          ]}
        >
          {body}
        </Pressable>
      ) : (
        <View style={[styles.row, selected && styles.rowSelected, style]}>{body}</View>
      )}
      {showDivider ? <HairlineDivider insetLeft={hasLeading ? 56 : 0} /> : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.dividerHairline,
  },
  row: {
    minHeight: 56,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    justifyContent: 'center' as const,
  },
  rowSelected: {
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderWidth: 1.5,
    borderColor: theme.colors.brandBorderSubtle,
  },
  rowPressed: {
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
  rowDisabled: {
    opacity: 0.5,
  },
  inner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
  },
  leadingWrap: {
    width: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: theme.radii.sm,
    borderCurve: theme.components.card.borderCurve,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  copy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  trailing: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
});
