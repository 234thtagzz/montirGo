import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ConfirmSheet } from '@/components/ui/confirm-sheet';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider, ListRow } from '@/components/ui/list-row';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { ThemeSwitcher } from '@/components/ui/theme-switcher';
import { useAuth } from '@/features/auth/service';
import {
  getMyClientSummary,
  type ClientProfileSummary,
} from '@/features/client/service';
import { useSessionUser } from '@/hooks/use-session-user';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';
import { formatIdentityNumber, formatMonthYear } from '@/utils/format';

export default function ClientProfileScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { user, loading, refresh } = useSessionUser();
  const { logout } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [identityOpen, setIdentityOpen] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [summary, setSummary] = useState<ClientProfileSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      getMyClientSummary()
        .then(setSummary)
        .catch(() => setSummary(null));
    }, [refresh]),
  );

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/(auth)/welcome');
    } catch {
      setLoggingOut(false);
    }
  };

  const name = user?.fullName || 'Pengguna MontirGo';
  const identityPreview =
    user?.phoneNumber || user?.email || 'Lihat detail akun dan identitas';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + theme.spacing.md }]}>
          <View style={styles.heroTop}>
            <AppText variant="overline" tone="muted">
              PROFIL CLIENT
            </AppText>
            <Badge label="Akun Client" tone="info" icon="person-outline" size="sm" />
          </View>

          <View style={styles.identity}>
            <Avatar name={name} uri={summary?.avatar_url} size={64} />
            <View style={styles.identityCopy}>
              <AppText variant="h2" numberOfLines={1}>
                {loading ? 'Memuat profil…' : name}
              </AppText>
              <AppText variant="body" tone="secondary" numberOfLines={1}>
                {user?.email ?? '-'}
              </AppText>
              <View style={styles.statPills}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Lihat pesanan saya"
                  onPress={() => router.push('/(client)/(tabs)/my-requests')}
                  style={({ pressed }) => [styles.statPill, pressed && styles.pressed]}
                >
                  <Ionicons name="receipt-outline" size={13} color={theme.colors.textBrand} />
                  <AppText variant="caption" tone="brand" tabular style={styles.statText}>
                    {summary ? `${summary.total_requests} Pesanan` : 'Pesanan'}
                  </AppText>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Lihat garasi saya"
                  onPress={() => router.push('/(client)/(tabs)/my-vehicles')}
                  style={({ pressed }) => [styles.statPill, pressed && styles.pressed]}
                >
                  <Ionicons name="car-outline" size={13} color={theme.colors.textBrand} />
                  <AppText variant="caption" tone="brand" tabular style={styles.statText}>
                    {summary ? `${summary.total_vehicles} Kendaraan` : 'Garasi'}
                  </AppText>
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          <AppText variant="overline" tone="muted" style={styles.groupLabel}>
            AKUN
          </AppText>
          <Surface variant="default" padding="none" style={styles.groupCard}>
            <ListRow
              icon="person-outline"
              title="Data Diri & Identitas"
              subtitle={identityPreview}
              onPress={() => setIdentityOpen(true)}
            />
          </Surface>

          <AppText variant="overline" tone="muted" style={styles.groupLabel}>
            AKTIVITAS & BANTUAN
          </AppText>
          <Surface variant="default" padding="none" style={styles.groupCard}>
            <ListRow
              icon="receipt-outline"
              title="Pesanan Saya"
              subtitle="Riwayat dan status bantuan montir"
              onPress={() => router.push('/(client)/(tabs)/my-requests')}
              showDivider
            />
            <ListRow
              icon="car-outline"
              title="Garasi Saya"
              subtitle="Kelola motor & mobil tersimpan"
              onPress={() => router.push('/(client)/(tabs)/my-vehicles')}
              showDivider
            />
            <ListRow
              icon="notifications-outline"
              title="Notifikasi"
              subtitle="Pembaruan pesanan & penawaran biaya"
              onPress={() => router.push('/(client)/notifications')}
              showDivider
            />
            <ListRow
              icon="alert-circle-outline"
              iconTone="warning"
              title="Keluhan Transaksi"
              subtitle="Laporkan kendala pesanan ke admin"
              onPress={() => router.push('/(client)/complaints')}
              showDivider
            />
            <ListRow
              icon="help-circle-outline"
              title="Daftar Layanan & Bantuan"
              subtitle="Kategori perbaikan dan panduan MontirGo"
              onPress={() => router.push('/(client)/services')}
              showDivider
            />
            <ListRow
              icon="mail-outline"
              iconTone="neutral"
              title="Email Dukungan"
              subtitle="support@montirgo.id"
              showChevron={false}
            />
          </Surface>

          <AppText variant="overline" tone="muted" style={styles.groupLabel}>
            TAMPILAN
          </AppText>
          <Surface variant="default" padding="sm">
            <ThemeSwitcher />
          </Surface>

          <Button
            label="Keluar dari akun"
            variant="dangerSubtle"
            shape="pill"
            icon="log-out-outline"
            onPress={() => setLogoutVisible(true)}
            style={styles.logout}
          />

          <AppText variant="caption" tone="muted" style={styles.footer}>
            MontirGo · Layanan montir panggilan
          </AppText>
        </View>
      </ScrollView>

      <BottomSheet
        visible={identityOpen}
        onClose={() => setIdentityOpen(false)}
        scrollable
        title="Data Diri & Identitas"
        subtitle="Informasi akun terdaftar di MontirGo"
        footer={
          <Button
            label="Tutup"
            variant="secondary"
            shape="pill"
            onPress={() => setIdentityOpen(false)}
          />
        }
      >
        <Surface variant="subtle" padding="none" style={styles.sheetGroup}>
          <InfoRow label="Nama lengkap" value={user?.fullName || 'Belum diisi'} />
          <HairlineDivider />
          <InfoRow label="Email" value={user?.email || 'Belum diisi'} />
          <HairlineDivider />
          <InfoRow
            label="Nomor WhatsApp"
            value={user?.phoneNumber || 'Belum diisi'}
            muted={!user?.phoneNumber}
          />
          <HairlineDivider />
          <InfoRow
            label="Nomor identitas (KTP)"
            value={formatIdentityNumber(user?.identityNumber) || 'Belum diisi'}
            muted={!user?.identityNumber}
          />
          <HairlineDivider />
          <InfoRow
            label="Bergabung sejak"
            value={summary?.joined_at ? formatMonthYear(summary.joined_at) : 'Belum tersedia'}
            muted={!summary?.joined_at}
          />
        </Surface>
      </BottomSheet>

      <ConfirmSheet
        visible={logoutVisible}
        loading={loggingOut}
        destructive
        icon="log-out-outline"
        title="Keluar dari akun?"
        message="Kamu perlu login kembali untuk memesan montir."
        confirmLabel="Keluar"
        onConfirm={() => void doLogout()}
        onCancel={() => (loggingOut ? undefined : setLogoutVisible(false))}
      />
    </View>
  );
}

function InfoRow({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.infoRow}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="bodyStrong" tone={muted ? 'muted' : 'primary'}>
        {value}
      </AppText>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  content: {
    paddingBottom: theme.spacing.xxxl,
  },
  hero: {
    backgroundColor: theme.colors.bgSurface,
    paddingHorizontal: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
    gap: theme.spacing.md,
  },
  heroTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.sm,
  },
  identity: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
  },
  identityCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  statPills: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  statPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  statText: {
    fontFamily: theme.fontFamily.semibold,
  },
  body: {
    paddingHorizontal: theme.spacing.screenPadding,
  },
  groupLabel: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
  },
  groupCard: {
    overflow: 'hidden' as const,
  },
  sheetGroup: {
    overflow: 'hidden' as const,
  },
  infoRow: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.xxs,
  },
  logout: {
    marginTop: theme.spacing.xl,
  },
  footer: {
    textAlign: 'center' as const,
    marginTop: theme.spacing.lg,
  },
  pressed: { opacity: 0.78 },
});
