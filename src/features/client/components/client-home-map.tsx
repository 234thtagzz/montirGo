import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import {
  buildHomeMapHtml,
  getMapThemeTokens,
} from '@/features/mechanic/components/trip/trip-map-html';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

const DEFAULT_CENTER = { lat: -6.2, lng: 106.816666 };

export interface ClientHomeMapProps {
  location: { lat: number; lng: number } | null;
  bottomInset: number;
  recenterNonce: number;
  onMapReady?: () => void;
}

interface HomeMapMessage {
  type?: 'ready' | 'error';
}

/**
 * Peta full-screen Beranda Client berbasis Leaflet 1.9.4 lokal.
 * Mendukung Light & Dark Mode dinamis, pin GPS pengguna, radius jangkauan,
 * serta penyesuaian pusat peta terhadap tinggi DraggableSheet.
 */
export function ClientHomeMap({
  location,
  bottomInset,
  recenterNonce,
  onMapReady,
}: ClientHomeMapProps) {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const webRef = useRef<ComponentRef<typeof WebView>>(null);

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const mapTokens = useMemo(() => getMapThemeTokens(theme), [theme]);
  const [initialTokens] = useState(() => mapTokens);
  const [initialCenter] = useState(() => location ?? DEFAULT_CENTER);
  const [initialHasGps] = useState(() => Boolean(location));

  const html = useMemo(
    () => buildHomeMapHtml(initialTokens, initialCenter, initialHasGps),
    [initialCenter, initialHasGps, initialTokens],
  );

  const run = useCallback(
    (script: string) => {
      if (!ready) return;
      webRef.current?.injectJavaScript(`${script} true;`);
    },
    [ready],
  );

  useEffect(() => {
    run(`window.HomeMap.setTheme(${JSON.stringify(mapTokens)});`);
  }, [mapTokens, run]);

  useEffect(() => {
    run(`window.HomeMap.setBottomInset(${Math.round(bottomInset)});`);
  }, [bottomInset, run]);

  useEffect(() => {
    if (!location) return;
    run(`window.HomeMap.setUserLocation(${location.lat}, ${location.lng}, true);`);
  }, [location, run]);

  useEffect(() => {
    if (recenterNonce === 0) return;
    run(`window.HomeMap.recenter();`);
  }, [recenterNonce, run]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const payload = JSON.parse(event.nativeEvent.data) as HomeMapMessage;
        if (payload.type === 'ready') {
          setReady(true);
          onMapReady?.();
        } else if (payload.type === 'error') {
          setFailed(true);
        }
      } catch {
        // Abaikan pesan non-JSON dari WebView.
      }
    },
    [onMapReady],
  );

  if (Platform.OS === 'web' || failed) {
    return (
      <View style={styles.fallback}>
        <View style={styles.fallbackBadge}>
          <Ionicons name="map-outline" size={28} color={theme.colors.textBrand} />
        </View>
        <AppText variant="label" tone="secondary" align="center">
          {Platform.OS === 'web'
            ? 'Peta interaktif tampil optimal di aplikasi mobile.'
            : 'Peta sedang offline — pilih layanan di bawah untuk memesan.'}
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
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
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: theme.colors.bgCanvas,
  },
  web: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  fallback: {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: theme.colors.bgCanvas,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: theme.spacing.xxxl,
    paddingBottom: 220,
    gap: theme.spacing.sm,
  },
  fallbackBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.brandSurfaceSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});
