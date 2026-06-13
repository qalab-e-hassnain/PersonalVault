// Screen 9 — Settings
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { colors, AUTO_LOCK_OPTIONS } from '@/src/constants';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { useAuthStore } from '@/src/stores/authStore';
import { useVaultStore } from '@/src/stores/vaultStore';
import { lockVault } from '@/src/auth/vaultService';
import { emptyTrash, getDeletedItems } from '@/src/db';
import { registerActivity } from '@/src/security/autoLock';

const FEEDBACK_EMAIL = 'support@quickgentech.com';
const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export default function SettingsScreen() {
  const router = useRouter();
  const autoLockMinutes = useSettingsStore((s) => s.autoLockMinutes);
  const biometricsEnabled = useSettingsStore((s) => s.biometricsEnabled);
  const autoBackupEnabled = useSettingsStore((s) => s.autoBackupEnabled);
  const lastBackupAt = useSettingsStore((s) => s.lastBackupAt);
  const setBiometricsEnabled = useSettingsStore((s) => s.setBiometricsEnabled);
  const setAutoBackupEnabled = useSettingsStore((s) => s.setAutoBackupEnabled);
  const setAutoLockMinutes = useSettingsStore((s) => s.setAutoLockMinutes);
  const setItems = useVaultStore((s) => s.setItems);

  const backupStale = lastBackupAt ? Date.now() - lastBackupAt > 7 * 24 * 60 * 60 * 1000 : true;

  const handleLock = async () => {
    try {
      await lockVault();
      router.replace('/lock');
    } catch {
      useAuthStore.getState().lock();
      router.replace('/lock');
    }
  };

  const handleEmptyTrash = async () => {
    try {
      const deleted = await getDeletedItems();
      if (deleted.length === 0) { Alert.alert('Trash is empty'); return; }
      Alert.alert(
        'Empty trash?',
        `Permanently delete ${deleted.length} item${deleted.length > 1 ? 's' : ''}? This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete permanently',
            style: 'destructive',
            onPress: async () => {
              await emptyTrash();
              const { getAllItems } = await import('@/src/db');
              const items = await getAllItems();
              setItems(items);
              Alert.alert('Trash emptied');
            },
          },
        ]
      );
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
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
            onValueChange={(v) => { setBiometricsEnabled(v); registerActivity(); }}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
            accessibilityLabel="Biometric unlock toggle"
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
                onPress={() => { setAutoLockMinutes(min); registerActivity(); }}
                accessibilityRole="button"
                accessibilityLabel={`Auto-lock after ${min} minutes`}
                accessibilityState={{ selected: autoLockMinutes === min }}
              >
                <Text style={[styles.lockOptionText, autoLockMinutes === min && styles.lockOptionTextActive]}>
                  {min}m
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.separator} />
        <Pressable
          style={styles.row}
          onPress={() => { registerActivity(); router.push('/settings/change-password'); }}
          accessibilityRole="button"
          accessibilityLabel="Change master password"
        >
          <Text style={styles.rowLabel}>Change master password</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
        <View style={styles.separator} />
        <Pressable
          style={styles.row}
          onPress={() => { registerActivity(); router.push('/settings/password-health'); }}
          accessibilityRole="button"
          accessibilityLabel="Password health"
        >
          <Text style={styles.rowLabel}>Password health</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
        <View style={styles.separator} />
        <Pressable
          style={styles.row}
          onPress={() => { registerActivity(); router.push('/settings/security'); }}
          accessibilityRole="button"
          accessibilityLabel="Security model"
        >
          <Text style={styles.rowLabel}>Security model</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      {/* Backup */}
      <Text style={styles.sectionLabel}>Backup</Text>
      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Auto-backup</Text>
          <Switch
            value={autoBackupEnabled}
            onValueChange={(v) => { setAutoBackupEnabled(v); registerActivity(); }}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
            accessibilityLabel="Auto-backup toggle"
          />
        </View>
        <View style={styles.separator} />
        <Pressable
          style={styles.row}
          onPress={() => { registerActivity(); router.push('/settings/backup'); }}
          accessibilityRole="button"
          accessibilityLabel="Backup and restore"
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>Backup & Restore</Text>
            {backupStale && (
              <Text style={styles.rowSub}>⚠ No recent backup</Text>
            )}
          </View>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      {/* Data */}
      <Text style={styles.sectionLabel}>Data</Text>
      <View style={styles.section}>
        <Pressable
          style={styles.row}
          onPress={() => { registerActivity(); router.push('/settings/trash'); }}
          accessibilityRole="button"
          accessibilityLabel="Browse trash"
        >
          <Text style={styles.rowLabel}>Trash</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
        <View style={styles.separator} />
        <Pressable
          style={styles.row}
          onPress={handleEmptyTrash}
          accessibilityRole="button"
          accessibilityLabel="Empty trash"
        >
          <Text style={[styles.rowLabel, { color: colors.danger }]}>Empty trash</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      {/* About */}
      <Text style={styles.sectionLabel}>About</Text>
      <View style={styles.section}>
        <View style={styles.row} accessibilityRole="text">
          <Text style={styles.rowLabel}>Version</Text>
          <Text style={styles.rowValue}>{APP_VERSION}</Text>
        </View>
        <View style={styles.separator} />
        <Pressable
          style={styles.row}
          onPress={() => {
            const url = `mailto:${FEEDBACK_EMAIL}?subject=Vault%20feedback&body=App%20version%3A%20${APP_VERSION}%0A%0A`;
            Linking.openURL(url).catch(() => Alert.alert('Could not open mail app'));
            registerActivity();
          }}
          accessibilityRole="button"
          accessibilityLabel="Send feedback by email"
        >
          <Text style={styles.rowLabel}>Send feedback</Text>
          <Text style={styles.rowChevron}>›</Text>
        </Pressable>
      </View>

      {/* Lock */}
      <Pressable
        style={styles.lockButton}
        onPress={handleLock}
        accessibilityRole="button"
        accessibilityLabel="Lock vault"
      >
        <Text style={styles.lockButtonText}>🔒 Lock vault</Text>
      </Pressable>

      <Text style={styles.disclaimer}>
        Vault is not a bank. Not financial advice. You are responsible for your master
        password and recovery phrase. We cannot recover them.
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
  rowLabel: { color: colors.text, fontSize: 16 },
  rowSub: { color: colors.warning, fontSize: 12, marginTop: 2 },
  rowValue: { color: colors.textMuted, fontSize: 15 },
  rowChevron: { color: colors.textMuted, fontSize: 20 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 16 },
  autoLockOptions: { flexDirection: 'row', gap: 6 },
  lockOption: {
    backgroundColor: colors.surfaceRaised, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  lockOptionActive: { backgroundColor: colors.accent },
  lockOptionText: { color: colors.textMuted, fontSize: 13 },
  lockOptionTextActive: { color: colors.background, fontWeight: '600' },
  lockButton: {
    backgroundColor: colors.surface, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 16, borderWidth: 1, borderColor: colors.danger + '44',
  },
  lockButtonText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
  disclaimer: {
    color: colors.textFaint, fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: 16,
  },
});
