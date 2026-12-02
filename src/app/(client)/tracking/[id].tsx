import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Seluruh alur live tracker kini menyatu di `/(client)/orders/[id]` agar
 * transisi dari Mode A (peta) ke Mode B (full-screen approval & pembayaran)
 * berjalan mulus di satu layar tanpa reload. Route ini dipertahankan sebagai redirect.
 */
export default function ClientTrackingRedirectScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  if (!id) {
    return <Redirect href="/(client)/(tabs)" />;
  }
  return <Redirect href={{ pathname: '/(client)/orders/[id]', params: { id } }} />;
}
