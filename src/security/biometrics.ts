// Biometric unlock — stores wrapped VK in iOS Keychain / Android Keystore
// behind biometric access control. This is the fast-path unlock (Face ID / fingerprint).
// The master-password path always works as fallback.

import * as Keychain from 'react-native-keychain';
import { useAuthStore } from '@/src/stores/authStore';
import { initDB } from '@/src/db';
import { vaultKeyToHex } from '@/src/crypto';
import { emptyTrash } from '@/src/db';
import { TRASH_RETENTION_DAYS } from '@/src/constants';

const KEYCHAIN_SERVICE = 'com.quickgentech.vault.vaultkey';

export async function storeBiometricKey(vaultKey: Uint8Array): Promise<boolean> {
  try {
    const hexKey = vaultKeyToHex(vaultKey);
    await Keychain.setGenericPassword('vault', hexKey, {
      service: KEYCHAIN_SERVICE,
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    return true;
  } catch {
    return false;
  }
}

export async function unlockWithBiometrics(): Promise<void> {
  const result = await Keychain.getGenericPassword({
    service: KEYCHAIN_SERVICE,
    authenticationPrompt: { title: 'Unlock Vault', cancel: 'Use Password' },
  });

  if (!result) {
    throw new Error('Biometric authentication failed');
  }

  const hexKey = result.password;
  const vaultKey = new Uint8Array(
    hexKey.match(/.{2}/g)!.map((byte) => parseInt(byte, 16)),
  );

  await initDB(vaultKey);

  const store = useAuthStore.getState();
  store.setVaultKey(vaultKey);
  store.setStatus('unlocked');
  store.resetFailedAttempts();

  await emptyTrash(TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000).catch(() => {});
}

export async function clearBiometricKey(): Promise<void> {
  await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
}

export async function isBiometricAvailable(): Promise<boolean> {
  try {
    const type = await Keychain.getSupportedBiometryType();
    return type !== null;
  } catch {
    return false;
  }
}
