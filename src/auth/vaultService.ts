// Vault lifecycle service — init, unlock, lock
// This is the single source of truth for the key hierarchy operations.

import { v4 as uuidv4 } from 'uuid';
import {
  initCrypto,
  generateVaultKey,
  generateKDFSalt,
  deriveMasterKey,
  wrapVaultKey,
  unwrapVaultKey,
  generateRecoveryPhrase,
  deriveKeyFromPhrase,
  vaultKeyToHex,
  uint8ToBase64,
  base64ToUint8,
  WrappedKey,
} from '@/src/crypto';
import { initDB, closeDB, getMeta, setMeta } from '@/src/db';
import { useAuthStore } from '@/src/stores/authStore';
import { TRASH_RETENTION_DAYS } from '@/src/constants';
import { emptyTrash } from '@/src/db';

// Meta keys stored in DB
const META_SCHEMA_VERSION = 'schema_version';
const META_KDF_SALT = 'kdf_salt';
const META_WRAPPED_PW = 'wrapped_key_password';
const META_RECOVERY_SALT = 'recovery_kdf_salt';
const META_WRAPPED_RECOVERY = 'wrapped_key_recovery';
const META_VAULT_INITIALIZED = 'vault_initialized';
const META_INSTALL_ID = 'install_id';

// ─── Read persisted setup state ───────────────────────────────────────────────

// Stores setup state in app-group accessible storage so we can check before DB init.
// We use a simple JSON file in the app sandbox for pre-init state.
import * as FileSystem from 'expo-file-system';

const SETUP_FILE = `${FileSystem.documentDirectory ?? '/'}vault_setup.json`;

interface SetupState {
  initialized: boolean;
  kdfSalt: string;       // base64
  wrappedPw: WrappedKey;
  recoverySalt: string;  // base64
  wrappedRecovery: WrappedKey;
}

async function readSetup(): Promise<SetupState | null> {
  try {
    const info = await FileSystem.getInfoAsync(SETUP_FILE);
    if (!info.exists) return null;
    const json = await FileSystem.readAsStringAsync(SETUP_FILE);
    return JSON.parse(json) as SetupState;
  } catch {
    return null;
  }
}

async function writeSetup(s: SetupState): Promise<void> {
  await FileSystem.writeAsStringAsync(SETUP_FILE, JSON.stringify(s));
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function isVaultInitialized(): Promise<boolean> {
  const s = await readSetup();
  return s?.initialized === true;
}

export interface VaultInitResult {
  recoveryPhrase: string[];
  recoverySalt: string; // base64 — store in backup header
}

export async function initializeVault(masterPassword: string): Promise<VaultInitResult> {
  await initCrypto();

  // 1. Generate vault key (VK)
  const vaultKey = generateVaultKey();

  // 2. KDF salt for password path
  const kdfSalt = generateKDFSalt();
  const masterKey = await deriveMasterKey(masterPassword, kdfSalt);

  // 3. Wrap VK with master key
  const wrappedPw = wrapVaultKey(vaultKey, masterKey);

  // 4. Recovery phrase path
  const phrase = generateRecoveryPhrase();
  const recoverySalt = generateKDFSalt();
  const recoveryKey = await deriveKeyFromPhrase(phrase, recoverySalt);
  const wrappedRecovery = wrapVaultKey(vaultKey, recoveryKey);

  // 5. Persist setup state (before DB init so we survive crashes)
  const setup: SetupState = {
    initialized: true,
    kdfSalt: uint8ToBase64(kdfSalt),
    wrappedPw,
    recoverySalt: uint8ToBase64(recoverySalt),
    wrappedRecovery,
  };
  await writeSetup(setup);

  // 6. Open DB with VK
  await initDB(vaultKey);
  await setMeta(META_VAULT_INITIALIZED, '1');
  await setMeta(META_INSTALL_ID, uuidv4());

  // 7. Update auth state
  const store = useAuthStore.getState();
  store.setVaultKey(vaultKey);
  store.setStatus('unlocked');
  store.resetFailedAttempts();

  return {
    recoveryPhrase: phrase,
    recoverySalt: uint8ToBase64(recoverySalt),
  };
}

export async function unlockWithPassword(password: string): Promise<void> {
  await initCrypto();

  const setup = await readSetup();
  if (!setup) throw new Error('Vault not initialized');

  const kdfSalt = base64ToUint8(setup.kdfSalt);
  const masterKey = await deriveMasterKey(password, kdfSalt);

  let vaultKey: Uint8Array;
  try {
    vaultKey = unwrapVaultKey(setup.wrappedPw, masterKey);
  } catch {
    throw new Error('Wrong password');
  }

  await initDB(vaultKey);

  const store = useAuthStore.getState();
  store.setVaultKey(vaultKey);
  store.setStatus('unlocked');
  store.resetFailedAttempts();

  // Maintenance: empty old trash
  await emptyTrash(TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000).catch(() => {});
}

export async function unlockWithRecoveryPhrase(
  phrase: string[],
  newPassword?: string,
): Promise<void> {
  await initCrypto();

  const setup = await readSetup();
  if (!setup) throw new Error('Vault not initialized');

  const recoverySalt = base64ToUint8(setup.recoverySalt);
  const recoveryKey = await deriveKeyFromPhrase(phrase, recoverySalt);

  let vaultKey: Uint8Array;
  try {
    vaultKey = unwrapVaultKey(setup.wrappedRecovery, recoveryKey);
  } catch {
    throw new Error('Invalid recovery phrase');
  }

  // If user wants to set a new password, re-wrap VK
  if (newPassword) {
    const newSalt = generateKDFSalt();
    const newMasterKey = await deriveMasterKey(newPassword, newSalt);
    const newWrapped = wrapVaultKey(vaultKey, newMasterKey);
    const updated: SetupState = {
      ...setup,
      kdfSalt: uint8ToBase64(newSalt),
      wrappedPw: newWrapped,
    };
    await writeSetup(updated);
  }

  await initDB(vaultKey);

  const store = useAuthStore.getState();
  store.setVaultKey(vaultKey);
  store.setStatus('unlocked');
  store.resetFailedAttempts();
}

export async function lockVault(): Promise<void> {
  await closeDB();
  useAuthStore.getState().lock();
}

export function getVaultKeyHex(): string | null {
  const vk = useAuthStore.getState().vaultKey;
  return vk ? vaultKeyToHex(vk) : null;
}

export async function getSetupState(): Promise<SetupState | null> {
  return readSetup();
}

export async function getRecoverySaltB64(): Promise<string | null> {
  const s = await readSetup();
  return s?.recoverySalt ?? null;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await initCrypto();

  const setup = await readSetup();
  if (!setup) throw new Error('Vault not initialized');

  const oldSalt = base64ToUint8(setup.kdfSalt);
  const oldMasterKey = await deriveMasterKey(currentPassword, oldSalt);

  let vaultKey: Uint8Array;
  try {
    vaultKey = unwrapVaultKey(setup.wrappedPw, oldMasterKey);
  } catch {
    throw new Error('Current password is incorrect');
  }

  const newSalt = generateKDFSalt();
  const newMasterKey = await deriveMasterKey(newPassword, newSalt);
  const newWrapped = wrapVaultKey(vaultKey, newMasterKey);

  await writeSetup({
    ...setup,
    kdfSalt: uint8ToBase64(newSalt),
    wrappedPw: newWrapped,
  });
}
