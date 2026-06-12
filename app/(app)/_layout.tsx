import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { registerActivity } from '@/src/security/autoLock';
import { lockVault } from '@/src/auth/vaultService';
import { useAuthStore } from '@/src/stores/authStore';
import { useRouter } from 'expo-router';

export default function AppLayout() {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);

  // Lock immediately when app goes to background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        lockVault().catch(() => { useAuthStore.getState().lock(); });
        router.replace('/lock');
      } else if (nextState === 'active') {
        registerActivity();
      }
    });
    return () => sub.remove();
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}
