import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { CustomIcon, type CustomIconName } from '@/components/ui/custom-icon';
import { Ionicons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import type { CalloutFeeTier } from '@/features/client/types';
import type { OrderStatus } from '@/features/service-request/status';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export type JourneyStageIndex = 0 | 1 | 2 | 3 | -1;

/** Memetakan 8 status resmi backend ke 4 milestone Live Journey. */
export function resolveJourneyStage(status: OrderStatus): JourneyStageIndex {
  switch (status) {
    case 'requested':
    case 'mechanic_assigned':
      return 0;
    case 'mechanic_accepted':
    case 'on_the_way':
      return 1;
    case 'arrived':
      return 2;
    case 'payment':
    case 'paid':
      return 3;
    case 'cancelled':
      return -1;
  }
}

function tierTransportIcon(tier: CalloutFeeTier): IconName {
  if (tier === 'mobil') return 'car-outline';
  if (tier === 'derek') return 'car-sport-outline';
  return 'bicycle-outline';
}

const MILESTONE_LABELS = ['Cari', 'Menuju', 'Perbaikan', 'Selesai'] as const;

export interface LiveJourneyStepperProps {
  status: OrderStatus;
  calloutTier: CalloutFeeTier;
  /** `'sheet'` = header Mode A ala GrabFood (ETA/status kiri + ilustrasi 2.5D kanan + bar); `'compact'` = bar ringkas. */
  variant?: 'sheet' | 'compact';
  title?: string;
  subtitle?: string | null;
  customIcon?: CustomIconName;
  trailingRight?: React.ReactNode;
}

/**
 * Kapsul bar Sky Blue yang meluncur mulus dari ikon tahap aktif menuju ikon
 * tahap berikutnya lalu berulang (Opsi 1A — Traveling Sweep).
 */
function ActiveSweepBar({ reduceMotion }: { reduceMotion: boolean }) {
  const styles = useThemedStyles(createStyles);
  const [trackWidth, setTrackWidth] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || trackWidth <= 0) {
      progress.set(0.3);
      return;
    }
    progress.set(0);
    progress.set(
      withRepeat(
        withTiming(1, {
          duration: 1350,
          easing: Easing.inOut(Easing.cubic),
        }),
        -1,
        false,
      ),
    );
  }, [progress, reduceMotion, trackWidth]);

  const barWidth = trackWidth > 0 ? Math.max(20, Math.round(trackWidth * 0.46)) : 0;

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: -barWidth + progress.get() * (trackWidth + barWidth),
      },
    ],
  }));

  return (
    <View
      style={styles.sweepHost}
      onLayout={(e) => {
        const next = Math.round(e.nativeEvent.layout.width);
        if (next > 0 && next !== trackWidth) {
          setTrackWidth(next);
        }
      }}
    >
      {reduceMotion ? (
        <View style={styles.segmentFillStatic} />
      ) : trackWidth > 0 ? (
        <Animated.View
          style={[
            styles.segmentSweep,
            { width: barWidth },
            sweepStyle,
          ]}
        />
      ) : null}
    </View>
  );
}

/**
 * Indikator perjalanan langsung 4 tahap (Cari -> Menuju -> Perbaikan -> Selesai)
 * yang menyambungkan Mode A (peta) dan Mode B (layar penuh approval/pembayaran/struk).
 */
export function LiveJourneyStepper({
  status,
  calloutTier,
  variant = 'sheet',
  title,
  subtitle,
  customIcon = 'journey-searching',
  trailingRight,
}: LiveJourneyStepperProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const reduceMotion = useReducedMotion();

  const stage = resolveJourneyStage(status);
  const isCompletedAll = status === 'paid';

  const milestoneIcons: IconName[] = [
    'search-outline',
    tierTransportIcon(calloutTier),
    'construct-outline',
    'checkmark-outline',
  ];

  const bar = (
    <View style={styles.trackWrap}>
      {MILESTONE_LABELS.map((label, index) => {
        const done = stage > index || isCompletedAll;
        const active = !isCompletedAll && stage === index;
        const segmentDone = stage > index || isCompletedAll;
        const segmentActive = !isCompletedAll && stage === index;

        return (
          <View
            key={label}
            style={[styles.stepUnit, index < MILESTONE_LABELS.length - 1 && styles.stepUnitFlex]}
          >
            <View style={styles.nodeColumn}>
              <View
                style={[
                  styles.nodeCircle,
                  done && styles.nodeDone,
                  active && styles.nodeActive,
                ]}
              >
                <Ionicons
                  name={milestoneIcons[index]}
                  size={14}
                  color={
                    done || active
                      ? theme.colors.actionPrimaryFg
                      : theme.colors.textMuted
                  }
                />
              </View>
              {variant === 'compact' ? (
                <AppText
                  variant="overline"
                  tone={done || active ? 'brand' : 'muted'}
                  numberOfLines={1}
                  style={styles.compactLabel}
                >
                  {label}
                </AppText>
              ) : null}
            </View>

            {index < MILESTONE_LABELS.length - 1 ? (
              <View
                style={[
                  styles.segmentTrack,
                  variant === 'compact' && styles.segmentTrackCompact,
                ]}
              >
                {segmentDone ? (
                  <View style={styles.segmentFill} />
                ) : segmentActive ? (
                  <ActiveSweepBar reduceMotion={Boolean(reduceMotion)} />
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );

  if (variant === 'compact') {
    return <View style={styles.compactWrap}>{bar}</View>;
  }

  return (
    <View style={styles.sheetWrap}>
      <View style={styles.heroRow}>
        <View style={styles.heroCopy}>
          {title ? (
            <AppText variant="h2" tone="primary" numberOfLines={2}>
              {title}
            </AppText>
          ) : null}
          {subtitle ? (
            <AppText variant="body" tone="secondary" numberOfLines={2}>
              {subtitle}
            </AppText>
          ) : null}
        </View>

        {trailingRight ?? (
          <CustomIcon
            name={customIcon}
            size={42}
            badge="circle"
            badgeSize={58}
            badgeTone="brand"
          />
        )}
      </View>

      {bar}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  sheetWrap: {
    gap: theme.spacing.md,
  },
  compactWrap: {
    paddingVertical: theme.spacing.xs,
  },
  heroRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing.md,
  },
  heroCopy: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  trackWrap: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
  },
  stepUnit: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
  },
  stepUnitFlex: {
    flex: 1,
  },
  nodeColumn: {
    alignItems: 'center' as const,
    gap: theme.spacing.xxs,
  },
  nodeCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.bgSurfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  nodeDone: {
    backgroundColor: theme.colors.actionPrimaryBg,
    borderColor: theme.colors.actionPrimaryBg,
  },
  nodeActive: {
    backgroundColor: theme.colors.actionPrimaryBg,
    borderColor: theme.colors.brandBorderSubtle,
  },
  compactLabel: {
    fontSize: 11,
    lineHeight: 14,
  },
  segmentTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.dividerHairline,
    marginTop: 12,
    marginHorizontal: theme.spacing.xs,
    overflow: 'hidden' as const,
  },
  segmentTrackCompact: {
    marginHorizontal: theme.spacing.xxs,
  },
  sweepHost: {
    flex: 1,
    height: '100%' as const,
    overflow: 'hidden' as const,
  },
  segmentFill: {
    flex: 1,
    backgroundColor: theme.colors.actionPrimaryBg,
    borderRadius: 2,
  },
  segmentFillStatic: {
    width: '55%' as const,
    height: '100%' as const,
    backgroundColor: theme.colors.actionPrimaryBg,
    borderRadius: 2,
  },
  segmentSweep: {
    height: '100%' as const,
    backgroundColor: theme.colors.actionPrimaryBg,
    borderRadius: 2,
  },
});
