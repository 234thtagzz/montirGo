import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export interface FloatingMapButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  tone?: 'default' | 'brand' | 'emergency';
  badgeCount?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Tombol melingkar mengambang (48x48) di atas peta untuk Back, Re-center GPS, dan aksi cepat.
 */
export function FloatingMapButton({
  icon,
  accessibilityLabel,
  onPress,
  tone = 'default',
  badgeCount,
  style,
}: FloatingMapButtonProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const iconTint =
    tone === 'brand'
      ? theme.colors.actionPrimaryFg
      : tone === 'emergency'
        ? theme.colors.actionEmergencyFg
        : theme.colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.circleBtn,
        theme.elevation.floating,
        tone === 'brand' && styles.circleBrand,
        tone === 'emergency' && styles.circleEmergency,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Ionicons name={icon} size={22} color={iconTint} />
      {typeof badgeCount === 'number' && badgeCount > 0 ? (
        <View style={styles.badgeDot}>
          <AppText variant="overline" tone="inverse">
            {badgeCount > 9 ? '9+' : String(badgeCount)}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

export interface FloatingMapPillProps {
  label: string;
  sublabel?: string;
  icon?: IconName;
  trailingIcon?: IconName;
  tone?: 'default' | 'brand' | 'emergency';
  tabular?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Pil mengambang di atas peta (lokasi GPS, CS/Keamanan, atau ringkasan saldo montir).
 */
export function FloatingMapPill({
  label,
  sublabel,
  icon,
  trailingIcon,
  tone = 'default',
  tabular = false,
  onPress,
  accessibilityLabel,
  style,
}: FloatingMapPillProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const iconTint =
    tone === 'brand'
      ? theme.colors.actionPrimaryFg
      : tone === 'emergency'
        ? theme.colors.actionEmergencyFg
        : theme.colors.textBrand;

  const textTone = tone === 'default' ? 'primary' : 'inverse';

  const content = (
    <>
      {icon ? <Ionicons name={icon} size={18} color={iconTint} /> : null}
      <View style={styles.pillCopy}>
        <AppText variant="label" tone={textTone} tabular={tabular} numberOfLines={1}>
          {label}
        </AppText>
        {sublabel ? (
          <AppText
            variant="caption"
            tone={tone === 'default' ? 'secondary' : 'inverseMuted'}
            numberOfLines={1}
          >
            {sublabel}
          </AppText>
        ) : null}
      </View>
      {trailingIcon ? (
        <Ionicons
          name={trailingIcon}
          size={16}
          color={tone === 'default' ? theme.colors.textMuted : iconTint}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View
        style={[
          styles.pill,
          theme.elevation.floating,
          tone === 'brand' && styles.circleBrand,
          tone === 'emergency' && styles.circleEmergency,
          style,
        ]}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        theme.elevation.floating,
        tone === 'brand' && styles.circleBrand,
        tone === 'emergency' && styles.circleEmergency,
        pressed && styles.pressed,
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

export interface FloatingMapControlsProps {
  topLeft?: ReactNode;
  topCenter?: ReactNode;
  topRight?: ReactNode;
  bottomLeft?: ReactNode;
  bottomRight?: ReactNode;
  /** Jarak dari bawah agar tombol re-center duduk tepat di atas DraggableSheet. */
  bottomOffset?: number;
}

/**
 * Overlay penempatan kontrol mengambang di atas peta dengan `pointerEvents="box-none"`.
 */
export function FloatingMapControls({
  topLeft,
  topCenter,
  topRight,
  bottomLeft,
  bottomRight,
  bottomOffset = 24,
}: FloatingMapControlsProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <View
        pointerEvents="box-none"
        style={[styles.topRow, { paddingTop: insets.top + theme.spacing.sm }]}
      >
        {topLeft ? (
          <View pointerEvents="box-none" style={styles.sideSlot}>
            {topLeft}
          </View>
        ) : null}
        <View pointerEvents="box-none" style={styles.centerSlot}>
          {topCenter}
        </View>
        {topRight ? (
          <View pointerEvents="box-none" style={[styles.sideSlot, styles.sideRight]}>
            {topRight}
          </View>
        ) : null}
      </View>

      {bottomLeft || bottomRight ? (
        <View pointerEvents="box-none" style={[styles.bottomRow, { bottom: bottomOffset }]}>
          <View pointerEvents="box-none">{bottomLeft}</View>
          <View pointerEvents="box-none">{bottomRight}</View>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  overlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  sideSlot: {
    minWidth: theme.touchTarget.min,
    alignItems: 'flex-start' as const,
  },
  sideRight: {
    alignItems: 'flex-end' as const,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center' as const,
  },
  bottomRow: {
    position: 'absolute' as const,
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    flexDirection: 'row' as const,
    alignItems: 'flex-end' as const,
    justifyContent: 'space-between' as const,
  },
  circleBtn: {
    width: theme.touchTarget.min,
    height: theme.touchTarget.min,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.floatingControlBg,
    borderWidth: 1,
    borderColor: theme.colors.floatingControlBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  circleBrand: {
    backgroundColor: theme.colors.actionPrimaryBg,
    borderColor: theme.colors.actionPrimaryBg,
  },
  circleEmergency: {
    backgroundColor: theme.colors.actionEmergencyBg,
    borderColor: theme.colors.actionEmergencyBg,
  },
  badgeDot: {
    position: 'absolute' as const,
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: theme.colors.actionEmergencyBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  pill: {
    minHeight: theme.touchTarget.min,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.floatingControlBg,
    borderWidth: 1,
    borderColor: theme.colors.floatingControlBorder,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    maxWidth: '100%' as const,
  },
  pillCopy: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
