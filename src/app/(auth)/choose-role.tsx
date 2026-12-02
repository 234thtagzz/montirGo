import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { CustomIcon, type CustomIconName } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { AuthScreen } from '@/features/auth/components/auth-screen';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

type Role = 'CLIENT' | 'MONTIR';

const ROLE_OPTIONS: {
  key: Role;
  title: string;
  description: string;
  icon: CustomIconName;
  points: readonly string[];
}[] = [
  {
    key: 'CLIENT',
    title: 'Pelanggan',
    description: 'Panggil montir darurat ke lokasimu kapan saja.',
    icon: 'tier-mobil',
    points: ['Biaya panggil transparan di awal', 'Lacak posisi montir secara langsung'],
  },
  {
    key: 'MONTIR',
    title: 'Mitra Montir',
    description: 'Terima order sekitar & kelola penghasilan bengkel.',
    icon: 'tier-motor',
    points: ['Order darurat terdekat langsung masuk', 'Saldo & penarikan tercatat rapi'],
  },
];

/**
 * Layar pilih peran pendaftaran dengan 2 kartu visual memakai CustomIcon Soft 2.5D.
 */
export default function ChooseRoleScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [role, setRole] = useState<Role>('CLIENT');
  const router = useRouter();

  return (
    <AuthScreen
      showBack
      backFallback="/(auth)/welcome"
      eyebrow="PENDAFTARAN AKUN"
      title="Gabung sebagai apa?"
      subtitle="Pilih peran yang sesuai dengan kebutuhanmu di MontirGo."
      footer={
        <>
          <Button
            label="Lanjutkan"
            trailingIcon="arrow-forward"
            shape="pill"
            size="cta"
            fullWidth
            onPress={() =>
              router.push({ pathname: '/(auth)/register', params: { role } })
            }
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
      <View style={styles.list}>
        {ROLE_OPTIONS.map((option) => {
          const active = role === option.key;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: active, selected: active }}
              accessibilityLabel={`Pilih peran ${option.title}`}
              onPress={() => setRole(option.key)}
              style={({ pressed }) => [
                styles.card,
                active && styles.cardActive,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.cardTop}>
                <CustomIcon
                  name={option.icon}
                  size={44}
                  badge="squircle"
                  badgeSize={60}
                  badgeTone={active ? 'surface' : 'subtle'}
                />
                <View style={styles.cardCopy}>
                  <AppText variant="h2" tone="primary">
                    {option.title}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {option.description}
                  </AppText>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active ? <View style={styles.radioDot} /> : null}
                </View>
              </View>

              <View style={styles.points}>
                {option.points.map((point) => (
                  <View key={point} style={styles.point}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={active ? theme.colors.textBrand : theme.colors.textMuted}
                    />
                    <AppText variant="caption" tone={active ? 'primary' : 'secondary'}>
                      {point}
                    </AppText>
                  </View>
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </AuthScreen>
  );
}

const createStyles = (theme: AppTheme) => ({
  list: {
    gap: theme.spacing.lg,
  },
  card: {
    borderRadius: theme.radii.xl,
    borderCurve: theme.components.card.borderCurve,
    borderWidth: 1.5,
    borderColor: theme.colors.borderDefault,
    backgroundColor: theme.colors.bgSurface,
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  cardActive: {
    borderColor: theme.colors.borderFocus,
    backgroundColor: theme.colors.brandSurfaceSubtle,
  },
  cardPressed: {
    opacity: 0.88,
  },
  cardTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
  },
  cardCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.borderDefault,
    backgroundColor: theme.colors.bgSurface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  radioActive: {
    borderColor: theme.colors.borderFocus,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.actionPrimaryBg,
  },
  points: {
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.dividerHairline,
    gap: theme.spacing.sm,
  },
  point: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
  },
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
