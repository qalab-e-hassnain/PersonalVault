// Screen 4 — Enable biometrics (Face ID / fingerprint) — skippable
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { useAuthStore } from '@/src/stores/authStore';

export default function BiometricsScreen() {
  const router = useRouter();
  const setBiometricsEnabled = useSettingsStore((s) => s.setBiometricsEnabled);
  const setStatus = useAuthStore((s) => s.setStatus);

  const enableAndContinue = async () => {
    // TODO Phase 3: call react-native-keychain to store VK with biometric access control
    setBiometricsEnabled(true);
    setStatus('unlocked');
    router.replace('/home');
  };

  const skip = () => {
    setStatus('unlocked');
    router.replace('/home');
  };

  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <Text style={styles.iconEmoji}>🔒</Text>
      </View>
      <Text style={styles.title}>Use Face ID?</Text>
      <Text style={styles.sub}>
        Unlock instantly with your face or fingerprint. Your master password always works
        as a fallback.
      </Text>

      <View style={styles.actions}>
        <Pressable style={styles.primaryButton} onPress={enableAndContinue}>
          <Text style={styles.primaryButtonText}>Enable biometrics</Text>
        </Pressable>
        <Pressable style={styles.ghostButton} onPress={skip}>
          <Text style={styles.ghostButtonText}>Skip for now</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 32,
    paddingTop: 100,
    paddingBottom: 60,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  icon: {
    width: 100,
    height: 100,
    backgroundColor: colors.surface,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconEmoji: { fontSize: 44 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700', textAlign: 'center' },
  sub: { color: colors.textMuted, fontSize: 16, textAlign: 'center', lineHeight: 24 },
  actions: { width: '100%', gap: 12 },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
  ghostButton: { borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  ghostButtonText: { color: colors.textMuted, fontSize: 15 },
});
