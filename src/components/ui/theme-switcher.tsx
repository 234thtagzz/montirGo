import { View } from 'react-native';
import { Segmented, type SegmentedOption } from '@/components/ui/segmented';
import { AppText } from '@/components/ui/text';
import { useAppTheme, useThemedStyles, type AppTheme, type ThemePreference } from '@/theme';

const OPTIONS: SegmentedOption<ThemePreference>[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
];

interface ThemeSwitcherProps {
  showLabel?: boolean;
}

export function ThemeSwitcher({ showLabel = false }: ThemeSwitcherProps) {
  const { preference, setPreference } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.wrap}>
      {showLabel ? (
        <AppText variant="caption" tone="secondary">
          Tampilan aplikasi
        </AppText>
      ) : null}
      <Segmented options={OPTIONS} value={preference} onChange={setPreference} />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  wrap: {
    gap: theme.spacing.sm,
  },
});
