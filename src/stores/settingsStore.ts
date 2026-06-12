import { create } from 'zustand';
import { AUTO_LOCK_MINUTES_DEFAULT } from '@/src/constants';

interface SettingsState {
  autoLockMinutes: number;
  biometricsEnabled: boolean;
  autoBackupEnabled: boolean;
  lastBackupAt: number | null;
  setAutoLockMinutes: (minutes: number) => void;
  setBiometricsEnabled: (enabled: boolean) => void;
  setAutoBackupEnabled: (enabled: boolean) => void;
  setLastBackupAt: (ts: number) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  autoLockMinutes: AUTO_LOCK_MINUTES_DEFAULT,
  biometricsEnabled: false,
  autoBackupEnabled: false,
  lastBackupAt: null,
  setAutoLockMinutes: (autoLockMinutes) => set({ autoLockMinutes }),
  setBiometricsEnabled: (biometricsEnabled) => set({ biometricsEnabled }),
  setAutoBackupEnabled: (autoBackupEnabled) => set({ autoBackupEnabled }),
  setLastBackupAt: (lastBackupAt) => set({ lastBackupAt }),
}));
