// Screen 10 — Backup & Restore
import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { colors } from '@/src/constants';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { useAuthStore } from '@/src/stores/authStore';
import { useVaultStore } from '@/src/stores/vaultStore';
import { shareBackup, exportToCloud, pickAndRestoreFromFile, restoreFromCloudLatest } from '@/src/backup/index';
import { upsertItem } from '@/src/db';
import { registerActivity } from '@/src/security/autoLock';
import { importFromCSV, ImportResult } from '@/src/utils/importCSV';
import { getAllItems } from '@/src/db';

type Op = 'cloud-export' | 'file-export' | 'cloud-import' | 'file-import' | 'csv-import' | null;

export default function BackupScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState<Op>(null);
  const lastBackupAt = useSettingsStore((s) => s.lastBackupAt);
  const setLastBackupAt = useSettingsStore((s) => s.setLastBackupAt);
  const autoBackupEnabled = useSettingsStore((s) => s.autoBackupEnabled);
  const vaultKey = useAuthStore((s) => s.vaultKey);
  const setItems = useVaultStore((s) => s.setItems);

  const lastBackupLabel = lastBackupAt
    ? new Date(lastBackupAt).toLocaleString()
    : 'Never';

  const isOld = lastBackupAt ? Date.now() - lastBackupAt > 7 * 24 * 60 * 60 * 1000 : true;

  const handleCloudExport = async () => {
    if (!vaultKey) { Alert.alert('Vault locked', 'Unlock first'); return; }
    setLoading('cloud-export');
    try {
      await exportToCloud();
      setLastBackupAt(Date.now());
      Alert.alert('Backup saved', 'Your vault has been backed up to cloud storage.');
    } catch (err) {
      Alert.alert('Cloud backup failed', (err as Error).message);
    } finally {
      setLoading(null);
      registerActivity();
    }
  };

  const handleFileExport = async () => {
    if (!vaultKey) { Alert.alert('Vault locked', 'Unlock first'); return; }
    setLoading('file-export');
    try {
      await shareBackup();
      setLastBackupAt(Date.now());
    } catch (err) {
      Alert.alert('Export failed', (err as Error).message);
    } finally {
      setLoading(null);
      registerActivity();
    }
  };

  const handleCloudImport = async () => {
    if (!vaultKey) { Alert.alert('Vault locked', 'Unlock first'); return; }
    Alert.alert(
      'Restore from cloud?',
      'This will merge the cloud backup with your current vault. Duplicate items may appear.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: async () => {
            setLoading('cloud-import');
            try {
              const payload = await restoreFromCloudLatest(vaultKey);
              for (const item of payload.items) { await upsertItem(item); }
              const refreshed = await getAllItems();
              setItems(refreshed);
              Alert.alert('Restored', `${payload.items.length} items imported.`);
            } catch (err) {
              Alert.alert('Restore failed', (err as Error).message);
            } finally {
              setLoading(null);
              registerActivity();
            }
          },
        },
      ]
    );
  };

  const handleFileImport = async () => {
    if (!vaultKey) { Alert.alert('Vault locked', 'Unlock first'); return; }
    setLoading('file-import');
    try {
      const payload = await pickAndRestoreFromFile(vaultKey);
      for (const item of payload.items) { await upsertItem(item); }
      const refreshed = await getAllItems();
      setItems(refreshed);
      Alert.alert('Restored', `${payload.items.length} items imported.`);
    } catch (err) {
      if ((err as Error).message !== 'No file selected') {
        Alert.alert('Import failed', (err as Error).message);
      }
    } finally {
      setLoading(null);
      registerActivity();
    }
  };

  const handleCSVImport = async () => {
    setLoading('csv-import');
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'text/comma-separated-values', copyToCacheDirectory: true });
      if (result.canceled) { setLoading(null); return; }
      const asset = (result as { assets?: Array<{ uri: string }> }).assets?.[0];
      if (!asset) { setLoading(null); return; }
      const csv = await FileSystem.readAsStringAsync(asset.uri);
      const { items: imported, skipped }: ImportResult = importFromCSV(csv);
      for (const item of imported) { await upsertItem(item); }
      const refreshed = await getAllItems();
      setItems(refreshed);
      const msg = skipped > 0 ? `${imported.length} imported, ${skipped} skipped.` : `${imported.length} imported.`;
      Alert.alert('CSV imported', msg);
    } catch (err) {
      Alert.alert('CSV import failed', (err as Error).message);
    } finally {
      setLoading(null);
      registerActivity();
    }
  };

  const isLoading = (op: Op) => loading === op;
  const anyLoading = loading !== null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Backup & Restore</Text>
        <View style={{ width: 50 }} />
      </View>

      {/* Status */}
      <View style={[styles.statusCard, isOld && styles.statusCardWarn]}>
        <Text style={styles.statusLabel}>Last backup</Text>
        <Text style={[styles.statusValue, isOld && { color: colors.warning }]}>
          {lastBackupLabel}
        </Text>
        <Text style={styles.statusHint}>
          {autoBackupEnabled
            ? '✓ Auto-backup is on'
            : isOld
            ? '⚠ Backup more than 7 days old — consider exporting.'
            : 'Auto-backup is off. Export manually below.'}
        </Text>
      </View>

      {/* Export */}
      <Text style={styles.sectionLabel}>Export</Text>
      <View style={styles.section}>
        <Pressable
          style={[styles.row, anyLoading && styles.rowDisabled]}
          onPress={handleCloudExport}
          disabled={anyLoading}
          accessibilityRole="button"
          accessibilityLabel="Backup to iCloud or Google Drive"
        >
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>☁ Backup to iCloud / Drive</Text>
            <Text style={styles.rowSub}>Encrypted — only you can open it</Text>
          </View>
          {isLoading('cloud-export')
            ? <ActivityIndicator size="small" color={colors.accent} />
            : <Text style={styles.rowChevron}>›</Text>}
        </Pressable>
        <View style={styles.separator} />
        <Pressable
          style={[styles.row, anyLoading && styles.rowDisabled]}
          onPress={handleFileExport}
          disabled={anyLoading}
          accessibilityRole="button"
          accessibilityLabel="Export backup file"
        >
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>📤 Export backup file</Text>
            <Text style={styles.rowSub}>Share via email, AirDrop, Files…</Text>
          </View>
          {isLoading('file-export')
            ? <ActivityIndicator size="small" color={colors.accent} />
            : <Text style={styles.rowChevron}>›</Text>}
        </Pressable>
      </View>

      {/* Restore */}
      <Text style={styles.sectionLabel}>Restore</Text>
      <View style={styles.section}>
        <Pressable
          style={[styles.row, anyLoading && styles.rowDisabled]}
          onPress={handleCloudImport}
          disabled={anyLoading}
          accessibilityRole="button"
          accessibilityLabel="Restore from cloud"
        >
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>☁ Restore from cloud</Text>
            <Text style={styles.rowSub}>Latest backup in your app cloud folder</Text>
          </View>
          {isLoading('cloud-import')
            ? <ActivityIndicator size="small" color={colors.accent} />
            : <Text style={styles.rowChevron}>›</Text>}
        </Pressable>
        <View style={styles.separator} />
        <Pressable
          style={[styles.row, anyLoading && styles.rowDisabled]}
          onPress={handleFileImport}
          disabled={anyLoading}
          accessibilityRole="button"
          accessibilityLabel="Import backup file"
        >
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>📥 Import backup file</Text>
            <Text style={styles.rowSub}>Pick a .enc file from Files app</Text>
          </View>
          {isLoading('file-import')
            ? <ActivityIndicator size="small" color={colors.accent} />
            : <Text style={styles.rowChevron}>›</Text>}
        </Pressable>
      </View>

      {/* Import from other apps */}
      <Text style={styles.sectionLabel}>Import from other apps</Text>
      <View style={styles.section}>
        <Pressable
          style={[styles.row, anyLoading && styles.rowDisabled]}
          onPress={handleCSVImport}
          disabled={anyLoading}
          accessibilityRole="button"
          accessibilityLabel="Import CSV from Chrome, Bitwarden, or 1Password"
        >
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>📋 Import CSV</Text>
            <Text style={styles.rowSub}>Chrome passwords, Bitwarden, 1Password export</Text>
          </View>
          {isLoading('csv-import')
            ? <ActivityIndicator size="small" color={colors.accent} />
            : <Text style={styles.rowChevron}>›</Text>}
        </Pressable>
      </View>

      <Text style={styles.info}>
        Backups are encrypted with your vault key. Without your master password or recovery
        phrase, the file is unreadable — even to us.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60, gap: 8 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24,
  },
  backButton: { color: colors.accent, fontSize: 17, width: 50 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  statusCard: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 20, gap: 6,
    borderWidth: 1, borderColor: colors.border, marginBottom: 8,
  },
  statusCardWarn: { borderColor: colors.warning },
  statusLabel: { color: colors.textMuted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8 },
  statusValue: { color: colors.text, fontSize: 18, fontWeight: '600' },
  statusHint: { color: colors.textMuted, fontSize: 13 },
  sectionLabel: {
    color: colors.textMuted, fontSize: 12, textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 16, marginBottom: 4,
  },
  section: {
    backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1,
    borderColor: colors.border, overflow: 'hidden',
  },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  rowDisabled: { opacity: 0.5 },
  rowContent: { flex: 1 },
  rowLabel: { color: colors.text, fontSize: 16 },
  rowSub: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  rowChevron: { color: colors.textMuted, fontSize: 20 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 16 },
  info: {
    color: colors.textFaint, fontSize: 13, lineHeight: 19,
    textAlign: 'center', marginTop: 16,
  },
});
