import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  TextInput,
  View,
  type NativeSyntheticEvent,
  type StyleProp,
  type TargetedEvent,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Ionicons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export type TextFieldVariant = 'outlined' | 'filled';
export type TextFieldRef = ComponentRef<typeof TextInput>;

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  hint?: string;
  error?: string | null;
  touched?: boolean;
  showError?: boolean;
  required?: boolean;
  /** `'filled'` menghadirkan input datar lembut khas aplikasi mobile modern (54px). */
  variant?: TextFieldVariant;
  leftIcon?: IconName;
  rightAccessory?: ReactNode;
  /** Slot meta kanan sejajar label (mis. counter `0/16` untuk KTP). */
  labelRight?: ReactNode;
  inputRef?: Ref<TextFieldRef>;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: TextInputProps['style'];
}

/**
 * Input teks berstandar WCAG AA (border >= 3:1) dengan validasi inline
 * yang muncul setelah blur, disentuh, atau submit (`showError`).
 */
export function TextField({
  label,
  hint,
  error,
  touched = false,
  showError = false,
  required = false,
  variant = 'outlined',
  leftIcon,
  rightAccessory,
  labelRight,
  inputRef,
  containerStyle,
  inputStyle,
  editable = true,
  onFocus,
  onBlur,
  multiline,
  ...rest
}: TextFieldProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [blurred, setBlurred] = useState(false);

  const hasVisibleError = Boolean(error && (blurred || touched || showError));

  const handleFocus = (e: NativeSyntheticEvent<TargetedEvent>) => {
    setFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: NativeSyntheticEvent<TargetedEvent>) => {
    setFocused(false);
    setBlurred(true);
    onBlur?.(e);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label || labelRight ? (
        <View style={styles.labelHeader}>
          <View style={styles.labelRow}>
            {label ? (
              <AppText variant="label" tone="primary">
                {label}
              </AppText>
            ) : null}
            {required ? (
              <AppText variant="label" tone="danger" accessibilityLabel="Wajib diisi">
                *
              </AppText>
            ) : null}
          </View>
          {labelRight ? <View style={styles.labelRight}>{labelRight}</View> : null}
        </View>
      ) : null}

      <View
        style={[
          styles.field,
          variant === 'filled' && styles.fieldFilled,
          multiline && styles.fieldMultiline,
          focused && (variant === 'filled' ? styles.fieldFilledFocused : styles.fieldFocused),
          hasVisibleError && styles.fieldError,
          !editable && styles.fieldDisabled,
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={18}
            color={
              hasVisibleError
                ? theme.colors.statusDangerFg
                : focused
                  ? theme.colors.borderFocus
                  : theme.colors.textMuted
            }
            style={multiline ? styles.iconTop : undefined}
          />
        ) : null}

        <TextInput
          ref={inputRef}
          editable={editable}
          multiline={multiline}
          placeholderTextColor={theme.components.input.placeholderColor}
          selectionColor={theme.colors.borderFocus}
          onFocus={handleFocus}
          onBlur={handleBlur}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            inputStyle,
          ]}
          {...rest}
        />

        {rightAccessory ? <View style={styles.rightAccessory}>{rightAccessory}</View> : null}
      </View>

      {hasVisibleError ? (
        <View style={styles.feedbackRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color={theme.colors.statusDangerFg} />
          <AppText variant="caption" tone="danger" style={styles.feedbackText}>
            {error}
          </AppText>
        </View>
      ) : hint ? (
        <AppText variant="caption" tone="muted" style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: {
    gap: theme.spacing.xs,
  },
  labelHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  labelRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xxs,
  },
  labelRight: {
    flexShrink: 0,
  },
  field: {
    minHeight: theme.components.input.minHeight,
    borderRadius: theme.components.input.radius,
    borderCurve: theme.components.input.borderCurve,
    borderWidth: 1.5,
    borderColor: theme.components.input.borderColor,
    backgroundColor: theme.components.input.bg,
    paddingHorizontal: theme.components.input.paddingHorizontal,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
  fieldFilled: {
    minHeight: 54,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    borderColor: theme.colors.borderDefault,
    paddingHorizontal: theme.spacing.lg,
  },
  fieldMultiline: {
    alignItems: 'flex-start' as const,
    paddingVertical: theme.spacing.md,
  },
  fieldFocused: {
    borderColor: theme.components.input.focusBorderColor,
  },
  fieldFilledFocused: {
    borderColor: theme.components.input.focusBorderColor,
    backgroundColor: theme.colors.bgSurface,
  },
  fieldError: {
    borderColor: theme.components.input.errorBorderColor,
  },
  fieldDisabled: {
    backgroundColor: theme.colors.bgSurfaceSubtle,
    opacity: 0.72,
  },
  iconTop: {
    marginTop: theme.spacing.xxs,
  },
  input: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: 15,
    lineHeight: 21,
    color: theme.components.input.textColor,
    paddingVertical: theme.spacing.sm,
  },
  inputMultiline: {
    minHeight: 84,
    textAlignVertical: 'top' as const,
    paddingVertical: theme.spacing.none,
  },
  rightAccessory: {
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  feedbackRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  feedbackText: {
    flex: 1,
  },
  hint: {
    marginTop: theme.spacing.xxs,
  },
});
