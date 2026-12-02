import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { ConfirmSheet } from '@/components/ui/confirm-sheet';
import { Ionicons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { AuthField } from '@/features/auth/components/auth-field';
import { AuthScreen } from '@/features/auth/components/auth-screen';
import {
  getAuthErrorMessage,
  setMyIdentityNumber,
  useAuth,
} from '@/features/auth/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

interface IdentityRequiredScreenProps {
  onSaved: () => void | Promise<void>;
}

/**
 * Gerbang wajib verifikasi KTP 16 digit (full-bleed native mobile, tanpa Alert.alert).
 */
export function IdentityRequiredScreen({ onSaved }: IdentityRequiredScreenProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const router = useRouter();
  const { logout } = useAuth();

  const [identityNumber, setIdentityNumber] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const identityError = !/^\d{16}$/.test(identityNumber)
    ? 'Nomor identitas (KTP) wajib diisi 16 digit angka.'
    : null;
  const ktpCount = identityNumber.length;
  const ktpComplete = ktpCount === 16;

  const handleSave = async () => {
    setSubmitted(true);
    if (identityError) return;
    setSaving(true);
    try {
      await setMyIdentityNumber(identityNumber);
      await onSaved();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: 'Gagal menyimpan',
        message: getAuthErrorMessage(error, 'Nomor identitas gagal disimpan. Coba lagi.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutVisible(false);
      router.replace('/(auth)/welcome');
    } catch {
      setLoggingOut(false);
      showToast({
        tone: 'danger',
        title: 'Gagal keluar',
        message: 'Tidak dapat keluar sekarang. Coba lagi.',
      });
    }
  };

  return (
    <>
      <AuthScreen
        showBack={false}
        eyebrow="VERIFIKASI IDENTITAS"
        title="Lengkapi Nomor KTP"
        subtitle="Demi keamanan akun dan transaksi, nomor identitas 16 digit wajib diisi sekali sebelum melanjutkan."
        footer={
          <>
            <Button
              label="Simpan & Lanjutkan"
              trailingIcon="checkmark"
              shape="pill"
              size="cta"
              fullWidth
              loading={saving}
              onPress={() => void handleSave()}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Keluar dari akun"
              disabled={loggingOut}
              onPress={() => setLogoutVisible(true)}
              style={({ pressed }) => [styles.logoutBtn, (pressed || loggingOut) && styles.pressed]}
            >
              <AppText variant="label" tone="secondary">
                {loggingOut ? 'Keluar…' : 'Keluar dari akun'}
              </AppText>
            </Pressable>
          </>
        }
      >
        <View style={styles.badgeWrap}>
          <Ionicons name="shield-checkmark-outline" size={28} color={theme.colors.textBrand} />
        </View>

        <AuthField
          label="Nomor Identitas (KTP)"
          labelRight={
            <AppText variant="caption" tone={ktpComplete ? 'success' : 'muted'} tabular>
              {ktpCount}/16
            </AppText>
          }
          icon="card-outline"
          required
          placeholder="16 digit sesuai KTP"
          value={identityNumber}
          onChangeText={(text) => setIdentityNumber(text.replace(/\D/g, '').slice(0, 16))}
          autoComplete="off"
          keyboardType="number-pad"
          maxLength={16}
          returnKeyType="done"
          error={identityError}
          showError={submitted}
          onSubmitEditing={() => void handleSave()}
        />

        <View style={styles.note}>
          <Ionicons name="lock-closed" size={16} color={theme.colors.statusWarningFg} />
          <AppText variant="caption" tone="warning" style={styles.flexCopy}>
            Nomor identitas hanya bisa diisi satu kali dan bersifat permanen. Pastikan 16 digit sudah benar sesuai KTP.
          </AppText>
        </View>
      </AuthScreen>

      <ConfirmSheet
        visible={logoutVisible}
        destructive
        loading={loggingOut}
        icon="log-out-outline"
        title="Keluar dari akun?"
        message="Nomor identitas wajib dilengkapi sebelum kamu dapat memakai MontirGo."
        confirmLabel="Keluar"
        onConfirm={() => void confirmLogout()}
        onCancel={() => (loggingOut ? undefined : setLogoutVisible(false))}
      />
    </>
  );
}

const createStyles = (theme: AppTheme) => ({
  badgeWrap: {
    width: 56,
    height: 56,
    borderRadius: theme.radii.lg,
    borderCurve: theme.components.card.borderCurve,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.brandBorderSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  note: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.statusWarningBg,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    padding: theme.spacing.md,
  },
  flexCopy: { flex: 1 },
  logoutBtn: {
    minHeight: theme.touchTarget.min,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  pressed: { opacity: 0.65 },
});
