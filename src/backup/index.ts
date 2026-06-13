// Backup & Restore — encrypted blob to iCloud/Google Drive or manual file.
// Header includes wrapped vault keys so the vault can be restored on a new device.
// Recovery key path: phrase → recovery key → unwrap VK → decrypt payload
// Password path: password + kdf_salt → master key → unwrap VK → decrypt payload

import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import { encryptData, decryptData, WrappedKey } from '@/src/crypto';
import { useAuthStore } from '@/src/stores/authStore';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { getAllItems } from '@/src/db';
import { BACKUP_KEEP_VERSIONS } from '@/src/constants';
import type { VaultItem } from '@/src/types';

const BACKUP_FORMAT_VERSION = 2;

export interface BackupHeader {
  formatVersion: number;
  createdAt: number;
  deviceName: string;
  // Recovery phrase restore path
  recoverySaltB64: string;
  wrappedVaultKeyRecovery: WrappedKey;
  // Password restore path
  kdfSaltB64: string;
  wrappedVaultKeyPassword: WrappedKey;
}

export interface BackupPayload {
  items: VaultItem[];
}

async function getDeviceName(): Promise<string> {
  return Platform.OS === 'ios' ? 'iPhone' : 'Android device';
}

// ─── Export ───────────────────────────────────────────────────────────────────

async function getSetupState() {
  const path = `${FileSystem.documentDirectory ?? '/tmp/'}vault_setup.json`;
  const raw = await FileSystem.readAsStringAsync(path);
  return JSON.parse(raw) as {
    kdfSalt: string;
    wrappedPw: WrappedKey;
    recoverySalt: string;
    wrappedRecovery: WrappedKey;
  };
}

async function buildBackupBlob(): Promise<string> {
  const vaultKey = useAuthStore.getState().vaultKey;
  if (!vaultKey) throw new Error('Vault not unlocked');

  const setup = await getSetupState();
  const items = await getAllItems();
  const payload: BackupPayload = { items };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = encryptData(payloadBytes, vaultKey);

  const header: BackupHeader = {
    formatVersion: BACKUP_FORMAT_VERSION,
    createdAt: Date.now(),
    deviceName: await getDeviceName(),
    recoverySaltB64: setup.recoverySalt,
    wrappedVaultKeyRecovery: setup.wrappedRecovery,
    kdfSaltB64: setup.kdfSalt,
    wrappedVaultKeyPassword: setup.wrappedPw,
  };

  return JSON.stringify({ header, encrypted });
}

function backupFilename(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `vault_backup_${date}.enc`;
}

export async function exportBackupToFile(): Promise<string> {
  const blob = await buildBackupBlob();
  const path = `${FileSystem.documentDirectory ?? '/tmp/'}${backupFilename()}`;
  await FileSystem.writeAsStringAsync(path, blob, { encoding: FileSystem.EncodingType.UTF8 });
  return path;
}

export async function shareBackup(): Promise<void> {
  const path = await exportBackupToFile();
  await Sharing.shareAsync(path, { mimeType: 'application/octet-stream', dialogTitle: 'Save vault backup' });
  // Clean up local temp file after sharing
  FileSystem.deleteAsync(path, { idempotent: true }).catch(() => {});
}

// ─── Cloud export ─────────────────────────────────────────────────────────────

async function pruneCloudBackups(): Promise<void> {
  try {
    const { CloudStorage } = await import('react-native-cloud-storage');
    const cs = CloudStorage as unknown as {
      listFiles: (p: string) => Promise<string[]>;
      deleteFile: (p: string) => Promise<void>;
    };
    const files = await cs.listFiles('/');
    const backups = files
      .filter((f: string) => f.startsWith('vault_backup_') && f.endsWith('.enc'))
      .sort();
    const excess = backups.slice(0, Math.max(0, backups.length - BACKUP_KEEP_VERSIONS));
    for (const f of excess) {
      await cs.deleteFile(`/${f}`).catch(() => {});
    }
  } catch {
    // Pruning is best-effort
  }
}

export async function exportToCloud(): Promise<void> {
  const blob = await buildBackupBlob();
  const filename = backupFilename();
  const localPath = `${FileSystem.documentDirectory ?? '/tmp/'}${filename}`;
  await FileSystem.writeAsStringAsync(localPath, blob);

  try {
    const { CloudStorage } = await import('react-native-cloud-storage');
    await CloudStorage.writeFile(`/${filename}`, blob);
  } catch {
    throw new Error('Cloud storage not available. Use "Export file" instead.');
  }

  // Remove local temp file and prune old cloud versions
  FileSystem.deleteAsync(localPath, { idempotent: true }).catch(() => {});
  await pruneCloudBackups();

  useSettingsStore.getState().setLastBackupAt(Date.now());
}

// ─── Restore ─────────────────────────────────────────────────────────────────

export function decryptBackupBlob(raw: string, vaultKey: Uint8Array): BackupPayload {
  const parsed = JSON.parse(raw) as { header: BackupHeader; encrypted: { ciphertext: string; nonce: string } };
  const payloadBytes = decryptData(parsed.encrypted, vaultKey);
  const payloadStr = new TextDecoder().decode(payloadBytes);
  return JSON.parse(payloadStr) as BackupPayload;
}

export function parseBackupHeader(raw: string): BackupHeader {
  const parsed = JSON.parse(raw) as { header: BackupHeader };
  return parsed.header;
}

export async function pickAndRestoreFromFile(vaultKey: Uint8Array): Promise<BackupPayload> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]) throw new Error('No file selected');
  const uri = result.assets[0].uri;
  const raw = await FileSystem.readAsStringAsync(uri);
  return decryptBackupBlob(raw, vaultKey);
}

export async function restoreFromCloudLatest(vaultKey: Uint8Array): Promise<BackupPayload> {
  const { CloudStorage } = await import('react-native-cloud-storage');
  const files = await (CloudStorage as unknown as { listFiles: (path: string) => Promise<string[]> }).listFiles('/');
  const backups = files
    .filter((f: string) => f.startsWith('vault_backup_') && f.endsWith('.enc'))
    .sort()
    .reverse();

  if (backups.length === 0) throw new Error('No backup found in cloud storage');
  const raw = await CloudStorage.readFile(`/${backups[0]}`);
  return decryptBackupBlob(raw, vaultKey);
}
