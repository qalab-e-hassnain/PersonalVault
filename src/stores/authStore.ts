import { create } from 'zustand';
import type { VaultStatus } from '@/src/types';

interface AuthState {
  status: VaultStatus;
  // Vault key held in memory while unlocked — never written to disk
  vaultKey: Uint8Array | null;
  failedAttempts: number;
  setStatus: (status: VaultStatus) => void;
  setVaultKey: (key: Uint8Array | null) => void;
  lock: () => void;
  incrementFailedAttempts: () => void;
  resetFailedAttempts: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'uninitialized',
  vaultKey: null,
  failedAttempts: 0,
  setStatus: (status) => set({ status }),
  setVaultKey: (vaultKey) => set({ vaultKey }),
  lock: () => set({ status: 'locked', vaultKey: null }),
  incrementFailedAttempts: () =>
    set((s) => ({ failedAttempts: s.failedAttempts + 1 })),
  resetFailedAttempts: () => set({ failedAttempts: 0 }),
}));
