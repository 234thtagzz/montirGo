import { useState, type ComponentProps, type ReactNode, type Ref } from 'react';
import { Pressable, TextInput, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons, type IconName } from '@/components/ui/icon';
import {
  TextField,
  type TextFieldRef,
  type TextFieldVariant,
} from '@/components/ui/text-field';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

interface AuthFieldProps extends ComponentProps<typeof TextInput> {
  label: string;
  icon: IconName;
  hint?: string;
  error?: string | null;
  showError?: boolean;
  required?: boolean;
  variant?: TextFieldVariant;
  labelRight?: ReactNode;
  inputRef?: Ref<TextFieldRef>;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Input form auth bergaya native mobile (default `filled`, tinggi 54px)
 * dengan toggle lihat kata sandi, auto-focus ref, dan validasi inline.
 */
export function AuthField({
  label,
  icon,
  hint,
  error,
  showError = false,
  required = false,
  variant = 'filled',
  labelRight,
  inputRef,
  containerStyle,
  secureTextEntry,
  ...inputProps
}: AuthFieldProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [visible, setVisible] = useState(false);
  const isPassword = Boolean(secureTextEntry);

  return (
    <TextField
      {...inputProps}
      inputRef={inputRef}
      variant={variant}
      label={label}
      labelRight={labelRight}
      hint={hint}
      leftIcon={icon}
      required={required}
      error={error}
      showError={showError}
      containerStyle={containerStyle}
      secureTextEntry={isPassword && !visible}
      rightAccessory={
        isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            hitSlop={8}
            onPress={() => setVisible((current) => !current)}
            style={({ pressed }) => [styles.eye, pressed && styles.pressed]}
          >
            <Ionicons
              name={visible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        ) : undefined
      }
    />
  );
}

const createStyles = (theme: AppTheme) => ({
  eye: {
    width: 36,
    height: 36,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  pressed: { opacity: 0.65 },
});
