import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Button } from '@/components/ui/button';
import { CustomIcon } from '@/components/ui/custom-icon';
import {
  FloatingMapButton,
  FloatingMapControls,
  FloatingMapPill,
} from '@/components/ui/floating-map-controls';
import { Ionicons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { buildPinPickerMapHtml, getMapThemeTokens } from '@/features/mechanic/components/trip/trip-map-html';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const DEFAULT_COORDS = { lat: -6.2, lng: 106.816666 };

interface PinMapMessage {
  type?: 'ready' | 'dragStart' | 'center' | 'error';
  lat?: number;
  lng?: number;
  userInitiated?: boolean;
}

export interface BookingMapHeaderProps {
  coords: { lat: number; lng: number } | null;
  address: string;
  locating: boolean;
  geocoding: boolean;
  locationError: string | null;
  mapSyncNonce: number;
  onBack: () => void;
  onPressLocationPill: () => void;
  onRecenterGps: () => void;
  onMapCenterChange: (coords: { lat: number; lng: number }) => void;
}

/**
 * Header peta interaktif Map-First untuk layar pemesanan client.
 * Pin tetap di tengah layar; saat peta digeser, koordinat & alamat terbarukan otomatis.
 */
export function BookingMapHeader({
  coords,
  address,
  locating,
  geocoding,
  locationError,
  mapSyncNonce,
  onBack,
  onPressLocationPill,
  onRecenterGps,
  onMapCenterChange,
}: BookingMapHeaderProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const webRef = useRef<ComponentRef<typeof WebView>>(null);
  const lastSyncedNonceRef = useRef(0);

  const mapHeight = Math.max(260, Math.min(360, Math.round(windowHeight * 0.42)));

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dragging, setDragging] = useState(false);

  const mapTokens = useMemo(() => getMapThemeTokens(theme), [theme]);
  const [initialTokens] = useState(() => mapTokens);
  const [initialCenter] = useState(() => coords ?? DEFAULT_COORDS);
  const html = useMemo(
    () => buildPinPickerMapHtml(initialTokens, initialCenter),
    [initialTokens, initialCenter],
  );

  const pinLift = useSharedValue(0);

  useEffect(() => {
    const target = dragging ? -8 : 0;
    if (reduceMotion) {
      pinLift.set(target);
      return;
    }
    pinLift.set(withSpring(target, theme.motion.spring));
  }, [dragging, pinLift, reduceMotion, theme.motion.spring]);

  const pinAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pinLift.get() }],
  }));

  const run = useCallback(
    (script: string) => {
      if (!ready) return;
      webRef.current?.injectJavaScript(`${script} true;`);
    },
    [ready],
  );

  useEffect(() => {
    run(`window.PinMap.setTheme(${JSON.stringify(mapTokens)});`);
  }, [run, mapTokens]);

  useEffect(() => {
    if (!ready || !coords || mapSyncNonce <= lastSyncedNonceRef.current) return;
    lastSyncedNonceRef.current = mapSyncNonce;
    run(`window.PinMap.setCenter(${coords.lat}, ${coords.lng}, true);`);
  }, [coords, mapSyncNonce, ready, run]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const payload = JSON.parse(event.nativeEvent.data) as PinMapMessage;
        if (payload.type === 'ready') {
          setReady(true);
        } else if (payload.type === 'dragStart') {
          setDragging(true);
        } else if (
          payload.type === 'center' &&
          typeof payload.lat === 'number' &&
          typeof payload.lng === 'number'
        ) {
          setDragging(false);
          if (payload.userInitiated !== false) {
            onMapCenterChange({ lat: payload.lat, lng: payload.lng });
          }
        } else if (payload.type === 'error') {
          setFailed(true);
        }
      } catch {
        // Abaikan pesan non-JSON dari WebView.
      }
    },
    [onMapCenterChange],
  );

  const pillLabel = locating
    ? 'Mencari lokasi GPS…'
    : geocoding
      ? 'Memperbarui alamat…'
      : address.trim()
        ? address.trim()
        : coords
          ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
          : 'Geser peta atau aktifkan GPS';

  const pillSublabel = locationError
    ? 'Tap untuk isi alamat / bantuan CS'
    : 'Geser peta untuk atur pin';

  const showFallback = Platform.OS === 'web' || failed;

  return (
    <View style={[styles.container, { height: mapHeight }]}>
      {showFallback ? (
        <View style={styles.fallback}>
          <Ionicons name="map-outline" size={28} color={theme.colors.textBrand} />
          <AppText variant="label" tone="primary" align="center">
            {Platform.OS === 'web'
              ? 'Peta geser pin tersedia di perangkat mobile'
              : 'Peta gagal dimuat, koordinat tetap siap'}
          </AppText>
          <AppText variant="caption" tone="secondary" align="center">
            {coords
              ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
              : 'Isi patokan alamat atau hubungi CS jika sinyal lemah.'}
          </AppText>
          <Button
            label="Isi Alamat / Bantuan CS"
            variant="outlineBrand"
            size="compact"
            shape="pill"
            onPress={onPressLocationPill}
          />
        </View>
      ) : (
        <>
          <WebView
            ref={webRef}
            source={{ html }}
            originWhitelist={['*']}
            style={styles.web}
            scrollEnabled={false}
            bounces={false}
            javaScriptEnabled
            domStorageEnabled
            androidLayerType="hardware"
            onMessage={handleMessage}
            onError={() => setFailed(true)}
          />

          {!ready ? (
            <View pointerEvents="none" style={styles.loadingOverlay}>
              <ActivityIndicator color={theme.colors.textBrand} />
              <AppText variant="caption" tone="muted">
                Menyiapkan peta…
              </AppText>
            </View>
          ) : null}

          <View pointerEvents="none" style={styles.crosshairWrap}>
            <Animated.View style={[styles.pinLiftWrap, pinAnimatedStyle]}>
              <CustomIcon name="marker-client-pin" size={44} />
            </Animated.View>
            <View style={[styles.pinShadow, dragging && styles.pinShadowDragging]} />
          </View>
        </>
      )}

      <FloatingMapControls
        topLeft={
          <FloatingMapButton
            icon="arrow-back"
            accessibilityLabel="Kembali"
            onPress={onBack}
          />
        }
        topCenter={
          <FloatingMapPill
            icon={locationError ? 'warning-outline' : 'location'}
            label={pillLabel}
            sublabel={pillSublabel}
            trailingIcon="create-outline"
            accessibilityLabel="Ubah alamat atau patokan lokasi"
            onPress={onPressLocationPill}
          />
        }
        bottomOffset={theme.spacing.xl + theme.spacing.sm}
        bottomRight={
          <FloatingMapButton
            icon={locating ? 'sync' : 'locate'}
            accessibilityLabel="Pusatkan ke GPS saya"
            onPress={onRecenterGps}
          />
        }
      />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: {
    position: 'relative' as const,
    backgroundColor: theme.colors.bgCanvas,
    overflow: 'hidden' as const,
  },
  web: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  loadingOverlay: {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: theme.colors.bgCanvas,
    gap: theme.spacing.xs,
  },
  fallback: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.bgSurfaceSubtle,
  },
  crosshairWrap: {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  pinLiftWrap: {
    marginTop: -40,
  },
  pinShadow: {
    width: 12,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.textPrimary,
    opacity: 0.24,
    marginTop: -2,
  },
  pinShadowDragging: {
    opacity: 0.12,
    transform: [{ scaleX: 0.75 }],
  },
});
