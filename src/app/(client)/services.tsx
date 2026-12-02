import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/ui/icon';
import { HairlineDivider, ListRow } from '@/components/ui/list-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { EmptyState } from '@/components/ui/state';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { SERVICE_CUSTOM_ICON } from '@/features/client/components/service-grid';
import { SERVICE_CATEGORIES, type ServiceCategory } from '@/features/service-request/categories';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const URGENT_KEYS = new Set(['montir', 'aki', 'ban', 'derek', 'bensin']);

function ServiceListItem({
  category,
  showDivider,
  onPress,
}: {
  category: ServiceCategory;
  showDivider: boolean;
  onPress: () => void;
}) {
  const customIcon = SERVICE_CUSTOM_ICON[category.key];

  return (
    <ListRow
      title={category.label}
      subtitle={category.description}
      customIcon={customIcon}
      customIconSize={40}
      icon={customIcon ? undefined : category.icon}
      iconTone={customIcon ? undefined : category.tone}
      showChevron
      showDivider={showDivider}
      onPress={onPress}
    />
  );
}

/**
 * Layar Semua Layanan Client bergaya datar native mobile (`ListRow` + `HairlineDivider` + `CustomIcon` 2.5D)
 * lengkap dengan pencarian cepat.
 */
export default function ServicesScreen() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const open = (category: ServiceCategory) => {
    if (category.route === 'vehicles') {
      router.push('/(client)/(tabs)/my-vehicles');
      return;
    }
    if (category.route === 'services') return;
    router.push({
      pathname: '/(client)/request/new',
      params: { category: category.key },
    });
  };

  const normalized = query.trim().toLowerCase();

  const visibleCategories = useMemo(
    () =>
      SERVICE_CATEGORIES.filter((category) => {
        if (category.route === 'services') return false;
        if (!normalized) return true;
        return (
          category.label.toLowerCase().includes(normalized) ||
          category.description.toLowerCase().includes(normalized) ||
          category.key.toLowerCase().includes(normalized)
        );
      }),
    [normalized],
  );

  const urgent = useMemo(
    () => visibleCategories.filter((category) => URGENT_KEYS.has(category.key)),
    [visibleCategories],
  );
  const others = useMemo(
    () => visibleCategories.filter((category) => !URGENT_KEYS.has(category.key)),
    [visibleCategories],
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Semua Layanan"
        subtitle="Pilih bantuan yang kamu butuhkan"
        variant={theme.isDark ? 'canvas' : 'surface'}
        showDivider
      />

      <View style={styles.searchWrap}>
        <TextField
          variant="filled"
          leftIcon="search-outline"
          placeholder="Cari layanan, mis. aki, ban, atau derek…"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoCorrect={false}
          rightAccessory={
            query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hapus pencarian"
                hitSlop={8}
                onPress={() => setQuery('')}
                style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
              >
                <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
              </Pressable>
            ) : undefined
          }
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, theme.spacing.xl) + theme.spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {visibleCategories.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="search-outline"
              message={`Tidak ada layanan untuk "${query.trim()}"`}
              hint="Coba kata kunci lain atau pilih Mogok / Mesin untuk menjelaskan keluhanmu."
              actionLabel="Reset Pencarian"
              onPressAction={() => setQuery('')}
            />
          </View>
        ) : (
          <>
            {urgent.length > 0 ? (
              <View style={styles.group}>
                <AppText variant="overline" tone="muted" style={styles.groupTitle}>
                  DARURAT DI LOKASI
                </AppText>
                <HairlineDivider />
                {urgent.map((category, index) => (
                  <ServiceListItem
                    key={category.key}
                    category={category}
                    showDivider={index < urgent.length - 1}
                    onPress={() => open(category)}
                  />
                ))}
              </View>
            ) : null}

            {others.length > 0 ? (
              <View style={styles.group}>
                <AppText variant="overline" tone="muted" style={styles.groupTitle}>
                  PERAWATAN & LAINNYA
                </AppText>
                <HairlineDivider />
                {others.map((category, index) => (
                  <ServiceListItem
                    key={category.key}
                    category={category}
                    showDivider={index < others.length - 1}
                    onPress={() => open(category)}
                  />
                ))}
              </View>
            ) : null}

            <View style={styles.noteBanner}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={theme.colors.textBrand}
              />
              <AppText variant="caption" tone="secondary" style={styles.flexCopy}>
                Semua layanan memakai Biaya Panggil Pasti transparan dan estimasi biaya perbaikan wajib kamu setujui sebelum dikerjakan.
              </AppText>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.isDark ? theme.colors.bgCanvas : theme.colors.bgSurface,
  },
  searchWrap: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  clearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  pressed: {
    opacity: 0.7,
  },
  content: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.xs,
    gap: theme.spacing.xl,
  },
  group: {
    gap: theme.spacing.xs,
  },
  groupTitle: {
    marginBottom: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
  },
  emptyWrap: {
    paddingTop: theme.spacing.xxl,
  },
  noteBanner: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    padding: theme.spacing.md,
  },
  flexCopy: {
    flex: 1,
  },
});
