// Auto-lock manager — watches AppState and idle timer
// Locks the vault when the app backgrounds or after N minutes of inactivity.

import { AppState, AppStateStatus } from 'react-native';
import { lockVault } from '@/src/auth/vaultService';
import { useAuthStore } from '@/src/stores/authStore';
import { useSettingsStore } from '@/src/stores/settingsStore';

let _idleTimer: ReturnType<typeof setTimeout> | null = null;
let _appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;

function clearIdleTimer() {
  if (_idleTimer) { clearTimeout(_idleTimer); _idleTimer = null; }
}

function resetIdleTimer() {
  clearIdleTimer();
  const minutes = useSettingsStore.getState().autoLockMinutes;
  const ms = minutes * 60 * 1000;
  _idleTimer = setTimeout(async () => {
    const { status } = useAuthStore.getState();
    if (status === 'unlocked') await lockVault();
  }, ms);
}

function handleAppStateChange(state: AppStateStatus) {
  const { status } = useAuthStore.getState();
  if (status !== 'unlocked') return;
  if (state === 'background' || state === 'inactive') {
    // Lock immediately when backgrounded
    lockVault().catch(() => {});
    clearIdleTimer();
  } else if (state === 'active') {
    resetIdleTimer();
  }
}

export function startAutoLock() {
  stopAutoLock();
  resetIdleTimer();
  _appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
}

export function stopAutoLock() {
  clearIdleTimer();
  _appStateSubscription?.remove();
  _appStateSubscription = null;
}

// Call this on any user interaction to reset the idle timer
export function registerActivity() {
  const { status } = useAuthStore.getState();
  if (status === 'unlocked') resetIdleTimer();
}
