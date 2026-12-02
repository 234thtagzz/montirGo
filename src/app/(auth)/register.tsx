import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Ionicons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import type { TextFieldRef } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import { AuthField } from '@/features/auth/components/auth-field';
import { AuthScreen } from '@/features/auth/components/auth-screen';
import { getAuthErrorMessage, useAuth, type UserRole } from '@/features/auth/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RegisterStep = 1 | 2 | 'verify_email';

/**
 * Alur pendaftaran bertahap 2 langkah bergaya native mobile:
 * - Step 1: Akun (Nama Lengkap, Email, Kata Sandi + indikator minimal 6 karakter)
 * - Step 2: Identitas (No. WhatsApp opsional + KTP 16 digit dengan counter 0/16)
 * - Pasca-daftar: langsung masuk ke Beranda jika sesi aktif, atau layar "Cek Email Kamu".
 */
export default function RegisterScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ role?: string }>();
  const initialRole: UserRole =
    typeof params.role === 'string' && params.role.toUpperCase() === 'MONTIR' ? 'MONTIR' : 'CLIENT';

  const emailRef = useRef<TextFieldRef>(null);
  const passwordRef = useRef<TextFieldRef>(null);
  const ktpRef = useRef<TextFieldRef>(null);

  const [step, setStep] = useState<RegisterStep>(1);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [step1Submitted, setStep1Submitted] = useState(false);
  const [step2Submitted, setStep2Submitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const nameError = !name.trim() ? 'Nama lengkap wajib diisi.' : null;
  const emailError = !EMAIL_RE.test(email.trim()) ? 'Masukkan alamat email yang valid.' : null;
  const passwordError = password.length < 6 ? 'Kata sandi minimal 6 karakter.' : null;
  const identityError = !/^\d{16}$/.test(identityNumber)
    ? 'Nomor identitas (KTP) wajib diisi 16 digit angka.'
    : null;

  const passwordValid = password.length >= 6;
  const ktpCount = identityNumber.length;
  const ktpComplete = ktpCount === 16;
  const roleLabel = role === 'MONTIR' ? 'Mitra Montir' : 'Pelanggan';

  const toggleRole = () => {
    setRole((prev) => (prev === 'MONTIR' ? 'CLIENT' : 'MONTIR'));
  };

  const handleNextStep = () => {
    setStep1Submitted(true);
    if (nameError || emailError || passwordError) return;
    setStep(2);
  };

  const handleRegister = async () => {
    setStep2Submitted(true);
    if (identityError) return;

    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const { user, needsConfirmation } = await register({
        name: name.trim(),
        email: normalizedEmail,
        password,
        phone: phone.trim(),
        identityNumber,
        role,
      });

      if (needsConfirmation || !user) {
        setStep('verify_email');
        return;
      }

      showToast({
        tone: 'success',
        title: 'Selamat datang di MontirGo!',
        message: `Akun ${user.role === 'MONTIR' ? 'Mitra Montir' : 'Pelanggan'} kamu sudah siap.`,
      });
      router.replace(user.role === 'MONTIR' ? '/(mechanic)/(tabs)' : '/(client)/(tabs)');
    } catch (error) {
      showToast({
        tone: 'danger',
        title: 'Gagal mendaftar',
        message: getAuthErrorMessage(error, 'Terjadi kesalahan saat pendaftaran.'),
      });
    } finally {
      setLoading(false);
    }
  };

  if (step === 'verify_email') {
    return (
      <AuthScreen
        showBack={false}
        title="Cek email kamu"
        subtitle="Kami sudah mengirim tautan verifikasi untuk mengaktifkan akun MontirGo kamu."
        footer={
          <Button
            label="Lanjut ke Masuk"
            trailingIcon="arrow-forward"
            shape="pill"
            size="cta"
            fullWidth
            onPress={() => router.replace('/(auth)/login')}
          />
        }
      >
        <View style={styles.verifyWrap}>
          <View style={styles.verifyBadge}>
            <Ionicons name="mail-unread-outline" size={34} color={theme.colors.textBrand} />
          </View>
          <View style={styles.verifyEmailBox}>
            <AppText variant="caption" tone="secondary" align="center">
              Tautan dikirim ke
            </AppText>
            <AppText variant="title" tone="primary" align="center">
              {email.trim().toLowerCase()}
            </AppText>
          </View>
          <AppText variant="body" tone="secondary" align="center">
            Buka inbox atau folder spam, ketuk tautan konfirmasi, lalu masuk kembali menggunakan email dan kata sandi yang baru dibuat.
          </AppText>
        </View>
      </AuthScreen>
    );
  }

  const rolePill = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Peran dipilih ${roleLabel}. Ketuk untuk mengganti peran.`}
      onPress={toggleRole}
      style={({ pressed }) => [styles.rolePill, pressed && styles.pressed]}
    >
      <Ionicons
        name={role === 'MONTIR' ? 'construct-outline' : 'car-sport-outline'}
        size={14}
        color={theme.colors.textBrand}
      />
      <AppText variant="caption" tone="brand">
        {roleLabel}
      </AppText>
      <Ionicons name="swap-horizontal" size={14} color={theme.colors.textBrand} />
    </Pressable>
  );

  if (step === 1) {
    return (
      <AuthScreen
        showBack
        backFallback="/(auth)/choose-role"
        eyebrow="LANGKAH 1 DARI 2"
        progress={0.5}
        topRight={rolePill}
        title="Buat akun baru"
        subtitle="Isi data masuk utamamu terlebih dahulu."
        footer={
          <>
            <Button
              label="Lanjutkan"
              trailingIcon="arrow-forward"
              shape="pill"
              size="cta"
              fullWidth
              onPress={handleNextStep}
            />
            <View style={styles.switchRow}>
              <AppText variant="body" tone="secondary">
                Sudah punya akun?
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Masuk ke akun"
                hitSlop={8}
                onPress={() => router.replace('/(auth)/login')}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <AppText variant="bodyStrong" tone="brand">
                  Masuk
                </AppText>
              </Pressable>
            </View>
          </>
        }
      >
        <AuthField
          label="Nama lengkap"
          icon="person-outline"
          required
          placeholder="Contoh: Budi Santoso"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
          error={nameError}
          showError={step1Submitted}
        />

        <AuthField
          inputRef={emailRef}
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
          showError={step1Submitted}
        />

        <View style={styles.passwordGroup}>
          <AuthField
            inputRef={passwordRef}
            label="Kata sandi"
            icon="lock-closed-outline"
            required
            placeholder="Minimal 6 karakter"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={handleNextStep}
            error={passwordError}
            showError={step1Submitted}
          />
          <View style={styles.ruleRow}>
            <Ionicons
              name={passwordValid ? 'checkmark-circle' : 'ellipse-outline'}
              size={16}
              color={passwordValid ? theme.colors.statusSuccessFg : theme.colors.textMuted}
            />
            <AppText variant="caption" tone={passwordValid ? 'success' : 'muted'}>
              Minimal 6 karakter
            </AppText>
          </View>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      showBack
      onBack={() => setStep(1)}
      eyebrow="LANGKAH 2 DARI 2"
      progress={1}
      topRight={rolePill}
      title="Kontak & verifikasi"
      subtitle="Nomor KTP melindungi keamanan transaksi bagi pelanggan dan montir."
      footer={
        <>
          <Button
            label="Buat Akun"
            trailingIcon="checkmark"
            shape="pill"
            size="cta"
            fullWidth
            loading={loading}
            onPress={() => void handleRegister()}
          />
          <View style={styles.switchRow}>
            <AppText variant="body" tone="secondary">
              Sudah punya akun?
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Masuk ke akun"
              hitSlop={8}
              onPress={() => router.replace('/(auth)/login')}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <AppText variant="bodyStrong" tone="brand">
                Masuk
              </AppText>
            </Pressable>
          </View>
        </>
      }
    >
      <AuthField
        label="Nomor WhatsApp (opsional)"
        icon="logo-whatsapp"
        placeholder="08xx xxxx xxxx"
        value={phone}
        onChangeText={setPhone}
        autoComplete="tel"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => ktpRef.current?.focus()}
        hint="Memudahkan koordinasi cepat saat bantuan darurat berlangsung."
      />

      <AuthField
        inputRef={ktpRef}
        label="Nomor Identitas (KTP)"
        labelRight={
          <AppText variant="caption" tone={ktpComplete ? 'success' : 'muted'} tabular>
            {ktpCount}/16
          </AppText>
        }
        icon="card-outline"
        required
        placeholder="Masukkan 16 digit sesuai KTP"
        value={identityNumber}
        onChangeText={(text) => setIdentityNumber(text.replace(/\D/g, '').slice(0, 16))}
        autoComplete="off"
        keyboardType="number-pad"
        maxLength={16}
        returnKeyType="done"
        onSubmitEditing={() => void handleRegister()}
        error={identityError}
        showError={step2Submitted}
      />

      <View style={styles.privacyNote}>
        <Ionicons name="shield-checkmark-outline" size={18} color={theme.colors.textBrand} />
        <AppText variant="caption" tone="secondary" style={styles.flexCopy}>
          Nomor identitas disimpan aman secara permanen dan hanya digunakan untuk verifikasi keamanan akun MontirGo.
        </AppText>
      </View>
    </AuthScreen>
  );
}

const createStyles = (theme: AppTheme) => ({
  rolePill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    minHeight: 36,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
  },
  passwordGroup: {
    gap: theme.spacing.xs,
  },
  ruleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
    paddingLeft: theme.spacing.xxs,
  },
  privacyNote: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    backgroundColor: theme.colors.brandSurfaceSubtle,
  },
  flexCopy: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.xs,
  },
  verifyWrap: {
    alignItems: 'center' as const,
    gap: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
  },
  verifyBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  verifyEmailBox: {
    width: '100%' as const,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radii.lg,
    borderCurve: theme.components.card.borderCurve,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    gap: theme.spacing.xxs,
  },
  pressed: {
    opacity: 0.72,
  },
});
