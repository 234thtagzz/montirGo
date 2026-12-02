import { Stack } from 'expo-router';

export const unstable_settings = { anchor: 'welcome' };

/**
 * Layout grup autentikasi (welcome, login, pilih peran, daftar 2 langkah, admin-only).
 */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    />
  );
}
