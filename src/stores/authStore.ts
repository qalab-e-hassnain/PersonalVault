import { create } from 'zustand';
import type { VaultStatus } from '@/src/types';

interface AuthState {
  status: VaultStatus;
  vaultKey: Uint8Array | null;
  failedAttempts: number;
  jailbroken: boolean;
  setStatus: (status: VaultStatus) => void;
  setVaultKey: (key: Uint8Array | null) => void;
  setJailbroken: (value: boolean) => void;
  lock: () => void;
  incrementFailedAttempts: () => void;
  resetFailedAttempts: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'uninitialized',
  vaultKey: null,
  failedAttempts: 0,
  jailbroken: false,
  setStatus: (status) => set({ status }),
  setVaultKey: (vaultKey) => set({ vaultKey }),
  setJailbroken: (jailbroken) => set({ jailbroken }),
  lock: () => set({ status: 'locked', vaultKey: null }),
  incrementFailedAttempts: () =>
    set((s) => ({ failedAttempts: s.failedAttempts + 1 })),
  resetFailedAttempts: () => set({ failedAttempts: 0 }),
}));
