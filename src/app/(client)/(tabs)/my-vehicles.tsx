import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Badge } from '@/components/ui/badge';
import { ConfirmSheet } from '@/components/ui/confirm-sheet';
import { CustomIcon } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider } from '@/components/ui/list-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import {
  deleteVehicle,
  listMyVehicles,
  type ClientVehicle,
} from '@/features/client/service';
import { VehiclePhoto } from '@/features/vehicles/components/vehicle-photo';
import { getVehicleTypeMeta } from '@/features/vehicles/constants';
import {
  getPrimaryVehicleId,
  setPrimaryVehicleId,
  sortVehiclesWithPrimary,
} from '@/features/vehicles/primary-storage';
import { useSessionUser } from '@/hooks/use-session-user';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

function VehicleLeadingVisual({ vehicle }: { vehicle: ClientVehicle }) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  if (vehicle.photo_url) {
    return (
      <VehiclePhoto
        value={vehicle.photo_url}
        height={64}
        style={styles.vehicleThumb}
        emptyLabel={null}
      />
    );
  }

  if (vehicle.type === 'motor' || vehicle.type === 'mobil') {
    return (
      <CustomIcon
        name={vehicle.type === 'motor' ? 'tier-motor' : 'tier-mobil'}
        size={40}
        badge="squircle"
        badgeSize={64}
        badgeTone="brand"
      />
    );
  }

  return (
    <View style={styles.otherIconTile}>
      <Ionicons name="cube-outline" size={26} color={theme.colors.textBrand} />
    </View>
  );
}

export default function MyVehiclesScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const { user } = useSessionUser();
  const userId = user?.id;
  const router = useRouter();

  const [vehicles, setVehicles] = useState<ClientVehicle[]>([]);
  const [primaryId, setPrimaryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ClientVehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [rows, storedPrimary] = await Promise.all([
        listMyVehicles(),
        userId ? getPrimaryVehicleId(userId) : Promise.resolve(null),
      ]);
      const validPrimary =
        storedPrimary && rows.some((item) => item.id === storedPrimary)
          ? storedPrimary
          : rows.length === 1
            ? rows[0].id
            : null;
      setPrimaryId(validPrimary);
      setVehicles(sortVehiclesWithPrimary(rows, validPrimary));
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const makePrimary = async (vehicle: ClientVehicle) => {
    if (!user?.id) return;
    setPrimaryId(vehicle.id);
    setVehicles((current) => sortVehiclesWithPrimary(current, vehicle.id));
    await setPrimaryVehicleId(user.id, vehicle.id);
    showToast({
      tone: 'success',
      title: 'Kendaraan utama diperbarui',
      message: `${vehicle.brand} ${vehicle.model} dipilih otomatis saat panggil montir.`,
    });
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const deletedId = pendingDelete.id;
      await deleteVehicle(deletedId);
      if (user?.id && primaryId === deletedId) {
        await setPrimaryVehicleId(user.id, null);
      }
      setPendingDelete(null);
      await load();
      showToast({
        tone: 'success',
        title: 'Kendaraan dihapus',
        message: 'Data kendaraan telah dihapus dari garasi.',
      });
    } catch (deleteError) {
      showToast({
        tone: 'danger',
        title: 'Gagal menghapus',
        message: deleteError instanceof Error ? deleteError.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const headerRight =
    !loading && vehicles.length > 0 ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tambah kendaraan"
        onPress={() => router.push('/(client)/vehicles/new')}
        style={({ pressed }) => [styles.addPill, pressed && styles.pressed]}
      >
        <Ionicons name="add" size={16} color={theme.colors.actionPrimaryFg} />
        <AppText variant="label" tone="inverse">
          Tambah
        </AppText>
      </Pressable>
    ) : undefined;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Garasi"
        subtitle={
          vehicles.length > 0
            ? `${vehicles.length} kendaraan tersimpan`
            : 'Kendaraan yang tersimpan'
        }
        showBack={false}
        right={headerRight}
      />

      {loading ? (
        <LoadingState message="Memuat kendaraan..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={theme.colors.actionPrimaryAltBg}
              colors={[theme.colors.actionPrimaryAltBg]}
            />
          }
        >
          {error ? (
            <ErrorState onRetry={() => void load()} />
          ) : vehicles.length === 0 ? (
            <EmptyState
              icon="car-outline"
              message="Garasi masih kosong"
              hint="Simpan kendaraanmu agar kategori motor/mobil terisi otomatis saat memanggil montir."
              actionLabel="Tambah Kendaraan"
              onPressAction={() => router.push('/(client)/vehicles/new')}
            />
          ) : (
            <View style={styles.list}>
              {vehicles.map((vehicle) => {
                const meta = getVehicleTypeMeta(vehicle.type);
                const isPrimary = vehicle.id === primaryId;

                return (
                  <Surface
                    key={vehicle.id}
                    variant={isPrimary ? 'elevated' : 'default'}
                    padding="none"
                    style={[styles.card, isPrimary && styles.cardPrimary]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Ubah ${vehicle.brand} ${vehicle.model}`}
                      onPress={() =>
                        router.push({
                          pathname: '/(client)/vehicles/new',
                          params: { id: vehicle.id },
                        })
                      }
                      style={({ pressed }) => [styles.cardTop, pressed && styles.pressed]}
                    >
                      <VehicleLeadingVisual vehicle={vehicle} />

                      <View style={styles.copy}>
                        <View style={styles.titleRow}>
                          <AppText variant="title" numberOfLines={1} style={styles.flexCopy}>
                            {vehicle.brand} {vehicle.model}
                          </AppText>
                          {isPrimary ? (
                            <Badge label="Utama" tone="info" icon="star" size="sm" />
                          ) : null}
                        </View>

                        <AppText variant="caption" tone="secondary">
                          {meta.label}
                          {vehicle.year ? ` · ${vehicle.year}` : ''}
                        </AppText>

                        <View style={styles.platePill}>
                          <AppText variant="label" style={styles.plateText}>
                            {vehicle.license_plate}
                          </AppText>
                        </View>
                      </View>
                    </Pressable>

                    <HairlineDivider />

                    <View style={styles.actionsRow}>
                      {!isPrimary ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Jadikan ${vehicle.brand} ${vehicle.model} kendaraan utama`}
                          onPress={() => void makePrimary(vehicle)}
                          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
                        >
                          <Ionicons
                            name="star-outline"
                            size={15}
                            color={theme.colors.textBrand}
                          />
                          <AppText variant="label" tone="brand">
                            Jadikan Utama
                          </AppText>
                        </Pressable>
                      ) : (
                        <View style={styles.primaryCaption}>
                          <Ionicons
                            name="checkmark-circle"
                            size={15}
                            color={theme.colors.statusInfoFg}
                          />
                          <AppText variant="caption" tone="info">
                            Dipilih otomatis saat pesan
                          </AppText>
                        </View>
                      )}

                      <View style={styles.actionsRight}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Ubah ${vehicle.brand} ${vehicle.model}`}
                          onPress={() =>
                            router.push({
                              pathname: '/(client)/vehicles/new',
                              params: { id: vehicle.id },
                            })
                          }
                          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
                        >
                          <Ionicons
                            name="create-outline"
                            size={16}
                            color={theme.colors.textSecondary}
                          />
                          <AppText variant="label" tone="secondary">
                            Ubah
                          </AppText>
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Hapus ${vehicle.brand} ${vehicle.model}`}
                          onPress={() => setPendingDelete(vehicle)}
                          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={16}
                            color={theme.colors.statusDangerFg}
                          />
                          <AppText variant="label" tone="danger">
                            Hapus
                          </AppText>
                        </Pressable>
                      </View>
                    </View>
                  </Surface>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      <ConfirmSheet
        visible={pendingDelete !== null}
        destructive
        loading={deleting}
        icon="trash-outline"
        title="Hapus kendaraan?"
        message={
          pendingDelete
            ? `${pendingDelete.brand} ${pendingDelete.model} (${pendingDelete.license_plate}) akan dihapus dari garasi.`
            : undefined
        }
        confirmLabel="Hapus kendaraan"
        onConfirm={() => void confirmDelete()}
        onCancel={() => (deleting ? undefined : setPendingDelete(null))}
      />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  addPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xxs,
    backgroundColor: theme.colors.actionPrimaryBg,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.md,
    minHeight: 36,
  },
  content: {
    padding: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.xxxl,
  },
  list: {
    gap: theme.spacing.md,
  },
  card: {
    overflow: 'hidden' as const,
  },
  cardPrimary: {
    borderColor: theme.colors.actionOutlineBrandBorder,
  },
  cardTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
    padding: theme.spacing.md,
  },
  vehicleThumb: {
    width: 64,
    height: 64,
    borderRadius: theme.radii.sm,
  },
  otherIconTile: {
    width: 64,
    height: 64,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  copy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  titleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  flexCopy: {
    flex: 1,
  },
  platePill: {
    alignSelf: 'flex-start' as const,
    marginTop: theme.spacing.xxs,
    backgroundColor: theme.colors.bgInverse,
    borderRadius: theme.radii.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
  },
  plateText: {
    ...theme.tabularNums,
    color: theme.colors.textInverse,
    letterSpacing: 0.8,
  },
  actionsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    minHeight: theme.touchTarget.min,
  },
  primaryCaption: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  actionsRight: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.md,
  },
  actionBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
  },
  pressed: {
    opacity: 0.72,
  },
});
