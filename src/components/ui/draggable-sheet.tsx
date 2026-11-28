import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type AccessibilityActionEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

export type SnapPoint = number | `${number}%`;

export interface DraggableSheetProps {
  /** Titik snap tinggi sheet dari bawah (urutan naik: `[peek, half, expanded]`). */
  snapPoints: readonly SnapPoint[];
  /** Indeks awal saat mount (default `0`). */
  initialSnapIndex?: number;
  /** Indeks terkontrol opsional untuk mengubah posisi sheet secara programatik. */
  snapIndex?: number;
  onSnapChange?: (index: number) => void;
  /** Header tetap yang bisa diseret untuk menggeser sheet. */
  header?: ReactNode;
  /** Konten utama di dalam sheet. */
  children: ReactNode;
  /** Footer menempel di bawah sheet (mis. CTA utama). */
  footer?: ReactNode;
  /** Bungkus `children` dalam `ScrollView` agar konten panjang tetap mulus (default `true`). */
  scrollable?: boolean;
  /** Jarak tambahan dari bawah (mis. di atas tab bar jika diperlukan). */
  bottomOffset?: number;
  /** Menonaktifkan gestur geser jika hanya ingin menampilkan 1 tinggi tetap. */
  enableDrag?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const VELOCITY_SNAP_THRESHOLD = 550;
const DEFAULT_SNAP_POINTS: readonly SnapPoint[] = ['32%', '62%'];

function resolveSnapHeight(point: SnapPoint, windowHeight: number): number {
  if (typeof point === 'number') {
    return Math.max(120, Math.min(point, windowHeight - 40));
  }
  const pct = Number.parseFloat(point.slice(0, -1));
  if (!Number.isFinite(pct)) return Math.round(windowHeight * 0.4);
  return Math.max(120, Math.min(Math.round((windowHeight * pct) / 100), windowHeight - 40));
}

/**
 * Persistent non-modal Bottom Sheet multi-snap berbasis Reanimated + RNGH v3.
 * Melayang di atas peta tanpa scrim gelap sehingga area peta di atasnya tetap interaktif.
 */
export function DraggableSheet({
  snapPoints,
  initialSnapIndex = 0,
  snapIndex,
  onSnapChange,
  header,
  children,
  footer,
  scrollable = true,
  bottomOffset = 0,
  enableDrag = true,
  accessibilityLabel = 'Panel informasi bawah',
  style,
}: DraggableSheetProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const resolvedHeights = useMemo(() => {
    const list = (snapPoints.length > 0 ? snapPoints : DEFAULT_SNAP_POINTS)
      .map((point) => resolveSnapHeight(point, windowHeight))
      .sort((a, b) => a - b);
    return list;
  }, [snapPoints, windowHeight]);

  const maxHeight = resolvedHeights[resolvedHeights.length - 1] ?? 480;

  // Offset Y relatif terhadap tinggi maksimum (0 = paling tinggi/expanded, positif = lebih turun/peek).
  const snapOffsets = useMemo(
    () => resolvedHeights.map((h) => Math.max(0, maxHeight - h)),
    [maxHeight, resolvedHeights],
  );

  const clampIndex = useCallback(
    (idx: number) => Math.max(0, Math.min(idx, snapOffsets.length - 1)),
    [snapOffsets.length],
  );

  const initialIdx = clampIndex(snapIndex ?? initialSnapIndex);
  const activeIndexRef = useRef(initialIdx);
  const translateY = useSharedValue(snapOffsets[initialIdx] ?? 0);
  const dragStartY = useSharedValue(snapOffsets[initialIdx] ?? 0);

  const animateToIndex = useCallback(
    (nextIndex: number, notify: boolean) => {
      const clamped = clampIndex(nextIndex);
      const targetY = snapOffsets[clamped] ?? 0;
      activeIndexRef.current = clamped;

      if (reduceMotion) {
        translateY.set(targetY);
      } else {
        translateY.set(withSpring(targetY, theme.motion.spring));
      }

      if (notify && onSnapChange) {
        onSnapChange(clamped);
      }
    },
    [clampIndex, onSnapChange, reduceMotion, snapOffsets, theme.motion.spring, translateY],
  );

  useEffect(() => {
    if (typeof snapIndex === 'number') {
      animateToIndex(snapIndex, false);
    }
  }, [animateToIndex, snapIndex]);

  // Selaraskan offset saat tinggi layar/orientasi berubah.
  useEffect(() => {
    const targetY = snapOffsets[clampIndex(activeIndexRef.current)] ?? 0;
    translateY.set(reduceMotion ? targetY : withTiming(targetY, { duration: theme.motion.fast }));
  }, [clampIndex, reduceMotion, snapOffsets, theme.motion.fast, translateY]);

  const handleSnapComplete = useCallback(
    (nextIdx: number) => {
      activeIndexRef.current = nextIdx;
      onSnapChange?.(nextIdx);
    },
    [onSnapChange],
  );

  const minOffset = snapOffsets[snapOffsets.length - 1] ?? 0;
  const maxOffset = snapOffsets[0] ?? 0;

  const panGesture = usePanGesture({
    enabled: enableDrag && snapOffsets.length > 1,
    activeOffsetY: [-8, 8],
    failOffsetX: [-24, 24],
    onActivate: () => {
      dragStartY.set(translateY.get());
    },
    onUpdate: (event) => {
      const raw = dragStartY.get() + event.translationY;
      if (raw < minOffset) {
        // Rubber-band lembut di atas batas tertinggi.
        translateY.set(minOffset + (raw - minOffset) * 0.2);
      } else if (raw > maxOffset) {
        translateY.set(maxOffset + (raw - maxOffset) * 0.2);
      } else {
        translateY.set(raw);
      }
    },
    onDeactivate: (event) => {
      const currentY = translateY.get();
      let closestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < snapOffsets.length; i += 1) {
        const dist = Math.abs(currentY - snapOffsets[i]);
        if (dist < bestDist) {
          bestDist = dist;
          closestIdx = i;
        }
      }

      if (event.velocityY < -VELOCITY_SNAP_THRESHOLD && closestIdx < snapOffsets.length - 1) {
        closestIdx += 1;
      } else if (event.velocityY > VELOCITY_SNAP_THRESHOLD && closestIdx > 0) {
        closestIdx -= 1;
      }

      const targetY = snapOffsets[closestIdx] ?? 0;
      if (reduceMotion) {
        translateY.set(targetY);
      } else {
        translateY.set(withSpring(targetY, theme.motion.spring));
      }
      scheduleOnRN(handleSnapComplete, closestIdx);
    },
  });

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'expand') {
      animateToIndex(activeIndexRef.current + 1, true);
    } else if (event.nativeEvent.actionName === 'collapse') {
      animateToIndex(activeIndexRef.current - 1, true);
    }
  };

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  const safeBottom = bottomOffset > 0 ? theme.spacing.md : Math.max(insets.bottom, theme.spacing.md);

  return (
    <View pointerEvents="box-none" style={[styles.overlay, { bottom: bottomOffset }]}>
      <Animated.View
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.sheet,
          theme.elevation.sheet,
          { height: maxHeight },
          sheetAnimatedStyle,
          style,
        ]}
      >
        <GestureDetector gesture={panGesture}>
          <View
            accessible={snapOffsets.length > 1}
            accessibilityRole="adjustable"
            accessibilityLabel="Geser panel naik atau turun"
            accessibilityActions={
              snapOffsets.length > 1
                ? [
                    { name: 'expand', label: 'Perluas panel' },
                    { name: 'collapse', label: 'Kecilkan panel' },
                  ]
                : undefined
            }
            onAccessibilityAction={handleAccessibilityAction}
            style={styles.dragZone}
          >
            <View style={styles.grabber} />
            {header ? <View style={styles.header}>{header}</View> : null}
          </View>
        </GestureDetector>

        {scrollable ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: footer ? theme.spacing.md : safeBottom },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.bodyStatic,
              { paddingBottom: footer ? theme.spacing.md : safeBottom },
            ]}
          >
            {children}
          </View>
        )}

        {footer ? (
          <View style={[styles.footer, { paddingBottom: safeBottom }]}>{footer}</View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  overlay: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
    justifyContent: 'flex-end' as const,
  },
  sheet: {
    backgroundColor: theme.components.sheet.bg,
    borderTopLeftRadius: theme.components.sheet.radius,
    borderTopRightRadius: theme.components.sheet.radius,
    borderCurve: theme.components.sheet.borderCurve,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.dividerHairline,
    overflow: 'hidden' as const,
  },
  dragZone: {
    paddingTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.xs,
  },
  grabber: {
    alignSelf: 'center' as const,
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.components.sheet.handleColor,
    marginBottom: theme.spacing.sm,
  },
  header: {
    paddingBottom: theme.spacing.xs,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.xs,
  },
  bodyStatic: {
    flex: 1,
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.xs,
  },
  footer: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.dividerHairline,
    backgroundColor: theme.colors.bgSurface,
  },
});
