import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { registerActivity } from '@/src/security/autoLock';
import { lockVault } from '@/src/auth/vaultService';
import { useAuthStore } from '@/src/stores/authStore';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { exportToCloud } from '@/src/backup';

export default function AppLayout() {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const autoBackupEnabled = useSettingsStore((s) => s.autoBackupEnabled);
  const lastBackupAt = useSettingsStore((s) => s.lastBackupAt);
  const setLastBackupAt = useSettingsStore((s) => s.setLastBackupAt);

  // Use refs so the AppState handler always reads fresh values without re-subscribing
  const autoBackupRef = useRef(autoBackupEnabled);
  const lastBackupRef = useRef(lastBackupAt);
  useEffect(() => { autoBackupRef.current = autoBackupEnabled; }, [autoBackupEnabled]);
  useEffect(() => { lastBackupRef.current = lastBackupAt; }, [lastBackupAt]);

  // Navigate to lock when status transitions to locked
  useEffect(() => {
    if (status === 'locked') {
      router.replace('/lock');
    }
  }, [status]);

  // Lock on background; trigger auto-backup on foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        lockVault().catch(() => { useAuthStore.getState().lock(); });
      } else if (nextState === 'active') {
        registerActivity();
        if (autoBackupRef.current) {
          const sinceLastMs = lastBackupRef.current ? Date.now() - lastBackupRef.current : Infinity;
          if (sinceLastMs > 24 * 60 * 60 * 1000) {
            exportToCloud()
              .then(() => setLastBackupAt(Date.now()))
              .catch(() => {});
          }
        }
      }
    });
    return () => sub.remove();
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}
