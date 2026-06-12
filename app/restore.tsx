// Screen 12 — Restore vault on a new device
import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';

type RestoreMode = 'cloud' | 'file' | 'phrase';

export default function RestoreScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<RestoreMode>('cloud');
  const [password, setPassword] = useState('');
  const [phrase, setPhrase] = useState('');

  const restore = () => {
    // TODO Phase 4:
    // 1. Find backup in iCloud/GDrive (cloud mode) or file picker (file mode)
    // 2. Decrypt with master password OR derive RK from phrase and decrypt
    // 3. Import DB, re-wrap VK for this device
    // 4. Navigate to enable biometrics
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Restore your vault</Text>
        <View style={{ width: 50 }} />
      </View>

      <Text style={styles.sub}>
        Find your backup and unlock it. Works with iCloud, Google Drive, or a manually
        exported .enc file.
      </Text>

      {/* Backup source toggle */}
      <Text style={styles.sectionLabel}>Backup source</Text>
      <View style={styles.segmented}>
        {(['cloud', 'file'] as const).map((m) => (
          <Pressable
            key={m}
            style={[styles.segment, mode === m && styles.segmentActive]}
            onPress={() => setMode(m)}
          >
            <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>
              {m === 'cloud' ? '☁ Cloud' : '📁 File'}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode === 'cloud' && (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Make sure you're signed into iCloud (iOS) or Google Drive (Android). Vault will
            search your app folder automatically.
          </Text>
        </View>
      )}

      {mode === 'file' && (
        <Pressable style={styles.filePickerButton}>
          {/* TODO Phase 4: react-native document picker */}
          <Text style={styles.filePickerText}>Pick a .enc file…</Text>
        </Pressable>
      )}

      {/* Unlock method toggle */}
      <Text style={styles.sectionLabel}>Unlock with</Text>
      <View style={styles.segmented}>
        {(['password', 'phrase'] as const).map((m) => (
          <Pressable
            key={m}
            style={[styles.segment, (mode === m || (m === 'password' && mode !== 'phrase')) && styles.segment]}
            onPress={() => setMode(m === 'password' ? (mode === 'file' ? 'file' : 'cloud') : 'phrase')}
          >
            <Text style={styles.segmentText}>
              {m === 'password' ? '🔑 Password' : '📝 Recovery phrase'}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode !== 'phrase' ? (
        <TextInput
          style={styles.input}
          placeholder="Master password"
          placeholderTextColor={colors.textFaint}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
      ) : (
        <TextInput
          style={[styles.input, styles.phraseInput]}
          placeholder="Enter all 12 recovery words, space-separated"
          placeholderTextColor={colors.textFaint}
          value={phrase}
          onChangeText={setPhrase}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
        />
      )}

      <Pressable style={styles.primaryButton} onPress={restore}>
        <Text style={styles.primaryButtonText}>Restore vault</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60, gap: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  backButton: { color: colors.accent, fontSize: 17, width: 50 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.accent },
  segmentText: { color: colors.textMuted, fontSize: 14 },
  segmentTextActive: { color: colors.background, fontWeight: '600' },
  infoBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  filePickerButton: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  filePickerText: { color: colors.accent, fontSize: 15 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  phraseInput: { minHeight: 100, textAlignVertical: 'top' },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
});
