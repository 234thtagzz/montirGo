import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootTokens, FontFamily, Spacing } from '@/theme';

const MARK_SIZE = 88;
const AURA_SIZE = 136;
const SPLASH_MARK = require('@/assets/images/splash-icon.png');

interface AppLoadingScreenProps {
  /** Teks status singkat di bawah indikator titik. */
  status?: string;
  /** Set true untuk memutar animasi keluar (fade + subtle zoom) sebelum layar dilepas. */
  exiting?: boolean;
  /** Lewati animasi masuk saat transisi dari boot ke cek sesi agar mulus. */
  instant?: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
}

/**
 * Layar tunggu aplikasi (Opsi 3A — Brand-Solid Sky Blue Continuity ala Grab).
 * Latar solid `#0284C7` menyambung persis dengan `expo-splash-screen` di `app.json`
 * tanpa gradient atau efek berat, dengan animasi glide logo + 3 titik lembut.
 */
export function AppLoadingScreen({
  status = 'Menyiapkan layanan…',
  exiting = false,
  instant = false,
  onLayout,
}: AppLoadingScreenProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const markProgress = useSharedValue(instant || reduceMotion ? 1 : 0);
  const wordmarkProgress = useSharedValue(instant || reduceMotion ? 1 : 0);
  const breathe = useSharedValue(0);
  const dot0 = useSharedValue(0.35);
  const dot1 = useSharedValue(0.35);
  const dot2 = useSharedValue(0.35);
  const exit = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;

    if (!instant) {
      markProgress.value = withSpring(1, { damping: 16, stiffness: 140, mass: 0.85 });
      wordmarkProgress.value = withDelay(
        140,
        withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }),
      );
    }

    breathe.value = withDelay(
      420,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
      ),
    );

    const pulseDot = (delayMs: number) =>
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 360, easing: Easing.out(Easing.quad) }),
            withTiming(0.32, { duration: 480, easing: Easing.in(Easing.quad) }),
            withDelay(240, withTiming(0.32, { duration: 1 })),
          ),
          -1,
        ),
      );

    dot0.value = pulseDot(0);
    dot1.value = pulseDot(160);
    dot2.value = pulseDot(320);
  }, [breathe, dot0, dot1, dot2, instant, markProgress, reduceMotion, wordmarkProgress]);

  useEffect(() => {
    if (exiting) {
      exit.value = withTiming(1, { duration: 280, easing: Easing.in(Easing.cubic) });
    }
  }, [exit, exiting]);

  const screenStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
    transform: [{ scale: 1 + exit.value * 0.03 }],
  }));

  const auraStyle = useAnimatedStyle(() => ({
    opacity: interpolate(markProgress.value, [0, 1], [0, 1]),
    transform: [{ scale: 0.94 + breathe.value * 0.08 }],
  }));

  const markStyle = useAnimatedStyle(() => ({
    opacity: interpolate(markProgress.value, [0, 1], [0, 1]),
    transform: [
      { translateX: interpolate(markProgress.value, [0, 1], [-22, 0]) },
      { scale: interpolate(markProgress.value, [0, 1], [0.9, 1]) * (1 + breathe.value * 0.03) },
    ],
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkProgress.value,
    transform: [{ translateY: interpolate(wordmarkProgress.value, [0, 1], [10, 0]) }],
  }));

  const dot0Style = useAnimatedStyle(() => ({
    opacity: dot0.value,
    transform: [{ scale: 0.8 + dot0.value * 0.35 }],
  }));
  const dot1Style = useAnimatedStyle(() => ({
    opacity: dot1.value,
    transform: [{ scale: 0.8 + dot1.value * 0.35 }],
  }));
  const dot2Style = useAnimatedStyle(() => ({
    opacity: dot2.value,
    transform: [{ scale: 0.8 + dot2.value * 0.35 }],
  }));

  return (
    <Animated.View
      accessibilityLabel="Memuat MontirGo"
      onLayout={onLayout}
      style={[styles.screen, screenStyle, exiting ? styles.screenExiting : null]}
    >
      <StatusBar style="light" />

      <View style={styles.center}>
        <View style={styles.markStage}>
          <Animated.View style={[styles.aura, auraStyle]} />
          <Animated.View style={markStyle}>
            <Image
              source={SPLASH_MARK}
              style={styles.markImage}
              contentFit="contain"
              cachePolicy="memory-disk"
              transition={0}
              accessibilityIgnoresInvertColors
            />
          </Animated.View>
        </View>

        <Animated.View style={[styles.wordmarkWrap, wordmarkStyle]}>
          <Text style={styles.wordmark} numberOfLines={1}>
            MontirGo
          </Text>
        </Animated.View>
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.lg) + Spacing.xl }]}>
        <View
          accessibilityLabel={status}
          accessibilityRole="progressbar"
          style={styles.dotsRow}
        >
          <Animated.View style={[styles.dot, dot0Style]} />
          <Animated.View style={[styles.dot, dot1Style]} />
          <Animated.View style={[styles.dot, dot2Style]} />
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.status} numberOfLines={1}>
          {status}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: BootTokens.bg,
  },
  screenExiting: {
    pointerEvents: 'none',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  markStage: {
    width: AURA_SIZE,
    height: AURA_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aura: {
    position: 'absolute',
    width: AURA_SIZE,
    height: AURA_SIZE,
    borderRadius: AURA_SIZE / 2,
    backgroundColor: BootTokens.auraBg,
  },
  markImage: {
    width: MARK_SIZE,
    height: MARK_SIZE,
  },
  wordmarkWrap: {
    width: '100%',
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  wordmark: {
    fontFamily: FontFamily.extrabold,
    fontStyle: 'italic',
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.5,
    color: BootTokens.text,
    textAlign: 'center',
    // Mencegah pemotongan huruf terakhir ("o") pada teks italic di Android.
    paddingHorizontal: Spacing.md,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    height: 14,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: BootTokens.dot,
  },
  status: {
    width: '100%',
    textAlign: 'center',
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: BootTokens.textMuted,
    paddingHorizontal: Spacing.md,
  },
});
