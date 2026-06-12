// Screen 10 — Backup & Restore
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useSettingsStore } from '@/src/stores/settingsStore';

export default function BackupScreen() {
  const router = useRouter();
  const lastBackupAt = useSettingsStore((s) => s.lastBackupAt);
  const autoBackupEnabled = useSettingsStore((s) => s.autoBackupEnabled);

  const lastBackupLabel = lastBackupAt
    ? new Date(lastBackupAt).toLocaleString()
    : 'Never';

  const exportBackup = () => {
    // TODO Phase 4: serialize DB → compress → encrypt with VK → write to iCloud/GDrive
  };

  const importBackup = () => {
    // TODO Phase 4: file picker → decrypt → import
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Backup & Restore</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Last backup</Text>
        <Text style={styles.statusValue}>{lastBackupLabel}</Text>
        <Text style={styles.statusHint}>
          {autoBackupEnabled
            ? '✓ Auto-backup is on — backs up after each change'
            : 'Auto-backup is off. Turn it on in Settings.'}
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Export</Text>
      <View style={styles.section}>
        <Pressable style={styles.row} onPress={exportBackup}>
          <View>
            <Text style={styles.rowLabel}>Backup to iCloud / Google Drive</Text>
            <Text style={styles.rowSub}>Encrypted blob — only you can open it</Text>
          </View>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
        <View style={styles.separator} />
        <Pressable style={styles.row} onPress={exportBackup}>
          <View>
            <Text style={styles.rowLabel}>Export backup file</Text>
            <Text style={styles.rowSub}>Share sheet — email it to yourself, save to Files</Text>
          </View>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionLabel}>Restore</Text>
      <View style={styles.section}>
        <Pressable style={styles.row} onPress={importBackup}>
          <View>
            <Text style={styles.rowLabel}>Restore from cloud</Text>
            <Text style={styles.rowSub}>Finds the latest backup in your cloud storage</Text>
          </View>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
        <View style={styles.separator} />
        <Pressable style={styles.row} onPress={importBackup}>
          <View>
            <Text style={styles.rowLabel}>Import backup file</Text>
            <Text style={styles.rowSub}>Pick a .enc file manually</Text>
          </View>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      <Text style={styles.info}>
        Backups are end-to-end encrypted with your vault key. Without your master password
        or recovery phrase, the file is unreadable — even to us.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60, gap: 8 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: { color: colors.accent, fontSize: 17, width: 50 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  statusLabel: { color: colors.textMuted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8 },
  statusValue: { color: colors.text, fontSize: 18, fontWeight: '600' },
  statusHint: { color: colors.textMuted, fontSize: 13 },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 16,
    marginBottom: 4,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLabel: { color: colors.text, fontSize: 16 },
  rowSub: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  rowChevron: { color: colors.textMuted, fontSize: 20 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 16 },
  info: {
    color: colors.textFaint,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 16,
  },
});
