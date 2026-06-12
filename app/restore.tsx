// Screen — Restore vault on a new device (no local vault_setup.json)
import { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { colors } from '@/src/constants';
import { decryptBackupBlob, parseBackupHeader } from '@/src/backup/index';
import {
  initCrypto, deriveMasterKey, deriveKeyFromPhrase, unwrapVaultKey,
  base64ToUint8,
} from '@/src/crypto';
import { initDB } from '@/src/db';
import { upsertItem } from '@/src/db';
import { useAuthStore } from '@/src/stores/authStore';
import { useVaultStore } from '@/src/stores/vaultStore';

type SourceMode = 'cloud' | 'file';
type UnlockMode = 'password' | 'phrase';

export default function RestoreScreen() {
  const router = useRouter();
  const setItems = useVaultStore((s) => s.setItems);
  const setVaultKey = useAuthStore((s) => s.setVaultKey);
  const setStatus = useAuthStore((s) => s.setStatus);
  const resetFailed = useAuthStore((s) => s.resetFailedAttempts);

  const [sourceMode, setSourceMode] = useState<SourceMode>('file');
  const [unlockMode, setUnlockMode] = useState<UnlockMode>('password');
  const [password, setPassword] = useState('');
  const [phrase, setPhrase] = useState('');
  const [backupUri, setBackupUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (!result.canceled && result.assets?.[0]) {
      setBackupUri(result.assets[0].uri);
    }
  };

  const restore = async () => {
    const unlockSecret = unlockMode === 'password' ? password.trim() : phrase.trim();
    if (!unlockSecret) {
      Alert.alert('Missing', `Enter your ${unlockMode === 'password' ? 'master password' : 'recovery phrase'}.`);
      return;
    }
    if (sourceMode === 'file' && !backupUri) {
      Alert.alert('No file', 'Pick a backup file first.');
      return;
    }

    setLoading(true);
    try {
      await initCrypto();

      // 1. Read raw backup
      let rawBlob: string;
      if (sourceMode === 'cloud') {
        const { CloudStorage } = await import('react-native-cloud-storage');
        const cloudClient = CloudStorage as unknown as { listFiles: (p: string) => Promise<string[]>; readFile: (p: string) => Promise<string> };
        const files = await cloudClient.listFiles('/');
        const backups = files
          .filter((f: string) => f.startsWith('vault_backup_') && f.endsWith('.enc'))
          .sort().reverse();
        if (backups.length === 0) throw new Error('No backup found in cloud storage.');
        rawBlob = await cloudClient.readFile(`/${backups[0]}`);
      } else {
        rawBlob = await FileSystem.readAsStringAsync(backupUri!);
      }

      // 2. Parse header (contains wrapped keys)
      const header = parseBackupHeader(rawBlob);

      // 3. Derive vault key from user's credentials
      let vaultKey: Uint8Array;
      if (unlockMode === 'password') {
        const kdfSalt = base64ToUint8(header.kdfSaltB64);
        const masterKey = await deriveMasterKey(password, kdfSalt);
        try {
          vaultKey = unwrapVaultKey(header.wrappedVaultKeyPassword, masterKey);
        } catch {
          throw new Error('Wrong password — could not decrypt backup.');
        }
      } else {
        const words = phrase.trim().split(/\s+/);
        if (words.length !== 12) throw new Error('Recovery phrase must be exactly 12 words.');
        const recoverySalt = base64ToUint8(header.recoverySaltB64);
        const recoveryKey = await deriveKeyFromPhrase(words, recoverySalt);
        try {
          vaultKey = unwrapVaultKey(header.wrappedVaultKeyRecovery, recoveryKey);
        } catch {
          throw new Error('Invalid recovery phrase — could not decrypt backup.');
        }
      }

      // 4. Decrypt payload
      const payload = decryptBackupBlob(rawBlob, vaultKey);

      // 5. Write a local setup.json so this device can unlock normally going forward
      const setupPath = `${FileSystem.documentDirectory ?? '/tmp/'}vault_setup.json`;
      const setup = {
        initialized: true,
        kdfSalt: header.kdfSaltB64,
        wrappedPw: header.wrappedVaultKeyPassword,
        recoverySalt: header.recoverySaltB64,
        wrappedRecovery: header.wrappedVaultKeyRecovery,
      };
      await FileSystem.writeAsStringAsync(setupPath, JSON.stringify(setup));

      // 6. Init DB with vault key
      await initDB(vaultKey);
      setVaultKey(vaultKey);
      setStatus('unlocked');
      resetFailed();

      // 7. Import items
      for (const item of payload.items) { await upsertItem(item); }
      setItems(payload.items);

      Alert.alert(
        'Vault restored',
        `${payload.items.length} item${payload.items.length === 1 ? '' : 's'} imported.`,
        [{ text: 'Continue', onPress: () => router.replace('/biometrics') }]
      );
    } catch (err) {
      Alert.alert('Restore failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Restore your vault</Text>
        <View style={{ width: 50 }} />
      </View>

      <Text style={styles.sub}>
        Find your encrypted backup and unlock it. Works with iCloud, Google Drive, or a manually exported .enc file.
      </Text>

      {/* Backup source */}
      <Text style={styles.sectionLabel}>Backup source</Text>
      <View style={styles.segmented}>
        {([['cloud', '☁ Cloud'], ['file', '📁 File']] as const).map(([m, label]) => (
          <Pressable
            key={m}
            style={[styles.segment, sourceMode === m && styles.segmentActive]}
            onPress={() => setSourceMode(m)}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: sourceMode === m }}
          >
            <Text style={[styles.segmentText, sourceMode === m && styles.segmentTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {sourceMode === 'cloud' && (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Make sure you're signed into iCloud (iOS) or Google Drive (Android). Vault will search your app folder automatically.
          </Text>
        </View>
      )}

      {sourceMode === 'file' && (
        <Pressable
          style={styles.filePickerButton}
          onPress={pickFile}
          accessibilityRole="button"
          accessibilityLabel="Pick a backup file"
        >
          <Text style={styles.filePickerText}>
            {backupUri ? `✓ ${backupUri.split('/').pop()}` : 'Pick a .enc backup file…'}
          </Text>
        </Pressable>
      )}

      {/* Unlock method */}
      <Text style={styles.sectionLabel}>Unlock with</Text>
      <View style={styles.segmented}>
        {([['password', '🔑 Password'], ['phrase', '📝 Recovery phrase']] as const).map(([m, label]) => (
          <Pressable
            key={m}
            style={[styles.segment, unlockMode === m && styles.segmentActive]}
            onPress={() => setUnlockMode(m)}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: unlockMode === m }}
          >
            <Text style={[styles.segmentText, unlockMode === m && styles.segmentTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {unlockMode === 'password' ? (
        <TextInput
          style={styles.input}
          placeholder="Master password"
          placeholderTextColor={colors.textFaint}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          accessibilityLabel="Master password"
        />
      ) : (
        <View>
          <TextInput
            style={[styles.input, styles.phraseInput]}
            placeholder="word1 word2 … (12 words, space-separated)"
            placeholderTextColor={colors.textFaint}
            value={phrase}
            onChangeText={setPhrase}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Recovery phrase, 12 words"
          />
          <Text style={styles.hint}>Enter all 12 recovery words separated by spaces.</Text>
        </View>
      )}

      <Pressable
        style={[styles.primaryButton, loading && { opacity: 0.7 }]}
        onPress={restore}
        disabled={loading}
        accessibilityRole="button"
        accessibilityLabel="Restore vault"
        accessibilityState={{ disabled: loading }}
      >
        {loading
          ? <ActivityIndicator color={colors.background} />
          : <Text style={styles.primaryButtonText}>Restore vault</Text>}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60, gap: 16 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8,
  },
  backButton: { color: colors.accent, fontSize: 17, width: 50 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  sectionLabel: {
    color: colors.textMuted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8,
  },
  segmented: {
    flexDirection: 'row', backgroundColor: colors.surface,
    borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: colors.border,
  },
  segment: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.accent },
  segmentText: { color: colors.textMuted, fontSize: 14 },
  segmentTextActive: { color: colors.background, fontWeight: '600' },
  infoBox: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  infoText: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  filePickerButton: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 20,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed',
  },
  filePickerText: { color: colors.accent, fontSize: 15 },
  input: {
    backgroundColor: colors.surface, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 16,
    color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border,
  },
  phraseInput: { minHeight: 100, textAlignVertical: 'top' },
  hint: { color: colors.textFaint, fontSize: 12, marginTop: 6, marginLeft: 4 },
  primaryButton: {
    backgroundColor: colors.accent, borderRadius: 14,
    paddingVertical: 18, alignItems: 'center', marginTop: 8,
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
});
