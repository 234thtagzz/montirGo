import { Pressable, View } from 'react-native';
import { CustomIcon, type ServiceIconName } from '@/components/ui/custom-icon';
import { AppText } from '@/components/ui/text';
import type { ServiceCategory } from '@/features/service-request/categories';
import { useThemedStyles, type AppTheme } from '@/theme';

export const SERVICE_CUSTOM_ICON: Record<string, ServiceIconName> = {
  ban: 'ban',
  aki: 'aki',
  montir: 'montir',
  derek: 'derek',
  bensin: 'bensin',
  servis: 'servis',
};

interface ServiceGridProps {
  categories: ServiceCategory[];
  onPressCategory: (category: ServiceCategory) => void;
}

/**
 * Grid layanan cepat 3x2 bergaya Grab/Gojek tanpa border kotak berat.
 * Memakai 6 CustomIcon Soft 2.5D di atas squircle lembut agar langsung 1-tap di thumb zone.
 */
export function ServiceGrid({ categories, onPressCategory }: ServiceGridProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.grid}>
      {categories.map((category) => {
        const iconName: ServiceIconName = SERVICE_CUSTOM_ICON[category.key] ?? 'montir';
        return (
          <Pressable
            key={category.key}
            accessibilityRole="button"
            accessibilityLabel={`${category.label}: ${category.description}`}
            onPress={() => onPressCategory(category)}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          >
            <CustomIcon
              name={iconName}
              size={38}
              badge="squircle"
              badgeSize={56}
              badgeTone="brand"
            />
            <AppText
              variant="caption"
              tone="primary"
              align="center"
              numberOfLines={2}
              style={styles.label}
            >
              {category.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    rowGap: theme.spacing.md,
  },
  tile: {
    width: '31.5%' as const,
    minHeight: 88,
    alignItems: 'center' as const,
    justifyContent: 'flex-start' as const,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xxs,
    borderRadius: theme.radii.md,
    borderCurve: theme.components.card.borderCurve,
    gap: theme.spacing.xs,
  },
  label: {
    fontFamily: theme.fontFamily.semibold,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.72,
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
});
