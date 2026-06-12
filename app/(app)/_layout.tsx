import { Stack } from 'expo-router';

export default function AppLayout() {
  // TODO Phase 3: AppState listener for auto-lock on background
  return <Stack screenOptions={{ headerShown: false }} />;
}
