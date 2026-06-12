// Screen 9 — Settings
import { View, Text, StyleSheet, ScrollView, Pressable, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, AUTO_LOCK_OPTIONS } from '@/src/constants';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { useAuthStore } from '@/src/stores/authStore';

export default function SettingsScreen() {
  const router = useRouter();
  const autoLockMinutes = useSettingsStore((s) => s.autoLockMinutes);
  const biometricsEnabled = useSettingsStore((s) => s.biometricsEnabled);
  const autoBackupEnabled = useSettingsStore((s) => s.autoBackupEnabled);
  const setBiometricsEnabled = useSettingsStore((s) => s.setBiometricsEnabled);
  const setAutoBackupEnabled = useSettingsStore((s) => s.setAutoBackupEnabled);
  const setAutoLockMinutes = useSettingsStore((s) => s.setAutoLockMinutes);
  const lock = useAuthStore((s) => s.lock);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 50 }} />
      </View>

      {/* Security */}
      <Text style={styles.sectionLabel}>Security</Text>

      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Biometric unlock</Text>
          <Switch
            value={biometricsEnabled}
            onValueChange={setBiometricsEnabled}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
          />
        </View>

        <View style={styles.separator} />

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Auto-lock</Text>
          <View style={styles.autoLockOptions}>
            {AUTO_LOCK_OPTIONS.map((min) => (
              <Pressable
                key={min}
                style={[styles.lockOption, autoLockMinutes === min && styles.lockOptionActive]}
                onPress={() => setAutoLockMinutes(min)}
              >
                <Text style={[styles.lockOptionText, autoLockMinutes === min && styles.lockOptionTextActive]}>
                  {min}m
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* Backup */}
      <Text style={styles.sectionLabel}>Backup</Text>
      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Auto-backup</Text>
          <Switch
            value={autoBackupEnabled}
            onValueChange={setAutoBackupEnabled}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
          />
        </View>
        <View style={styles.separator} />
        <Pressable style={styles.row} onPress={() => router.push('/settings/backup')}>
          <Text style={styles.rowLabel}>Backup & Restore</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      {/* Data */}
      <Text style={styles.sectionLabel}>Data</Text>
      <View style={styles.section}>
        <Pressable style={styles.row}>
          {/* TODO Phase 2: navigate to trash screen */}
          <Text style={styles.rowLabel}>Trash</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      {/* About */}
      <Text style={styles.sectionLabel}>About</Text>
      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Version</Text>
          <Text style={styles.rowValue}>1.0.0</Text>
        </View>
        <View style={styles.separator} />
        <Pressable style={styles.row}>
          {/* TODO Phase 5: open security whitepaper markdown */}
          <Text style={styles.rowLabel}>Security model</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      <Pressable style={styles.lockButton} onPress={lock}>
        <Text style={styles.lockButtonText}>Lock vault</Text>
      </Pressable>

      <Text style={styles.disclaimer}>
        Vault is not a bank, not financial advice. You are responsible for your master
        password and recovery phrase. We cannot recover them.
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
  rowValue: { color: colors.textMuted, fontSize: 15 },
  rowChevron: { color: colors.textMuted, fontSize: 20 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 16 },
  autoLockOptions: { flexDirection: 'row', gap: 6 },
  lockOption: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  lockOptionActive: { backgroundColor: colors.accent },
  lockOptionText: { color: colors.textMuted, fontSize: 13 },
  lockOptionTextActive: { color: colors.background, fontWeight: '600' },
  lockButton: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  lockButtonText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
  disclaimer: {
    color: colors.textFaint,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 16,
  },
});
