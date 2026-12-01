import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import type { TextFieldRef } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import { AuthField } from '@/features/auth/components/auth-field';
import { AuthScreen } from '@/features/auth/components/auth-screen';
import { getAuthErrorMessage, useAuth } from '@/features/auth/service';
import { useThemedStyles, type AppTheme } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Layar Login native mobile (full-bleed datar, input filled, pill CTA di thumb zone).
 * Catatan: Fitur "Lupa kata sandi?" sengaja ditunda (terdokumentasi di docs/plan/phase-1-welcome-auth.md).
 */
export default function LoginScreen() {
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const { login } = useAuth();
  const router = useRouter();

  const passwordRef = useRef<TextFieldRef>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const trimmedEmail = email.trim();
  const emailError = !trimmedEmail
    ? 'Email wajib diisi.'
    : !EMAIL_RE.test(trimmedEmail)
      ? 'Masukkan format email yang valid.'
      : null;
  const passwordError = !password ? 'Kata sandi wajib diisi.' : null;

  const handleLogin = async () => {
    setSubmitted(true);
    if (emailError || passwordError) return;

    setLoading(true);
    try {
      const { user } = await login({ email: trimmedEmail.toLowerCase(), password });
      if (user.role === 'ADMIN') {
        router.replace('/(auth)/admin-only');
      } else if (user.role === 'MONTIR') {
        router.replace('/(mechanic)/(tabs)');
      } else {
        router.replace('/(client)/(tabs)');
      }
    } catch (error) {
      showToast({
        tone: 'danger',
        title: 'Login gagal',
        message: getAuthErrorMessage(error, 'Email atau kata sandi salah.'),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      showBack
      backFallback="/(auth)/welcome"
      title="Selamat datang kembali"
      subtitle="Masuk dengan akun MontirGo kamu untuk melanjutkan."
      footer={
        <>
          <Button
            label="Masuk"
            trailingIcon="arrow-forward"
            shape="pill"
            size="cta"
            fullWidth
            loading={loading}
            onPress={() => void handleLogin()}
          />
          <View style={styles.switchRow}>
            <AppText variant="body" tone="secondary">
              Belum punya akun?
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Daftar akun baru"
              hitSlop={8}
              onPress={() => router.push('/(auth)/choose-role')}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <AppText variant="bodyStrong" tone="brand">
                Daftar sekarang
              </AppText>
            </Pressable>
          </View>
        </>
      }
    >
      <AuthField
        label="Email"
        icon="mail-outline"
        required
        placeholder="nama@email.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={emailError}
        showError={submitted}
      />
      <AuthField
        inputRef={passwordRef}
        label="Kata sandi"
        icon="lock-closed-outline"
        required
        placeholder="Masukkan kata sandi"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        error={passwordError}
        showError={submitted}
        onSubmitEditing={() => void handleLogin()}
      />
    </AuthScreen>
  );
}

const createStyles = (theme: AppTheme) => ({
  switchRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.xs,
  },
  pressed: {
    opacity: 0.7,
  },
});
