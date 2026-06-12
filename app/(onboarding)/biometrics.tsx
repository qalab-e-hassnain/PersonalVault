// Screen 4 — Enable biometrics
import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { useAuthStore } from '@/src/stores/authStore';
import { storeBiometricKey, isBiometricAvailable } from '@/src/security/biometrics';

export default function BiometricsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const setBiometricsEnabled = useSettingsStore((s) => s.setBiometricsEnabled);
  const vaultKey = useAuthStore((s) => s.vaultKey);

  const enableAndContinue = async () => {
    if (!vaultKey) { router.replace('/home'); return; }
    setLoading(true);
    try {
      const available = await isBiometricAvailable();
      if (!available) {
        Alert.alert('Biometrics unavailable', 'No biometric hardware found or no biometrics enrolled. You can enable this later in Settings.');
        router.replace('/home');
        return;
      }
      await storeBiometricKey(vaultKey);
      setBiometricsEnabled(true);
    } catch {
      Alert.alert('Could not enable biometrics', 'You can enable it later in Settings.');
    } finally {
      setLoading(false);
      router.replace('/home');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.icon} accessibilityLabel="Lock icon">
        <Text style={styles.iconEmoji}>🔒</Text>
      </View>
      <Text style={styles.title}>Use Face ID?</Text>
      <Text style={styles.sub}>
        Unlock instantly with your face or fingerprint. Your master password always works as a fallback.
      </Text>
      <View style={styles.actions}>
        <Pressable
          style={[styles.primaryButton, loading && { opacity: 0.7 }]}
          onPress={enableAndContinue}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel="Enable biometrics"
        >
          <Text style={styles.primaryButtonText}>Enable biometrics</Text>
        </Pressable>
        <Pressable
          style={styles.ghostButton}
          onPress={() => router.replace('/home')}
          accessibilityRole="button"
          accessibilityLabel="Skip biometrics"
        >
          <Text style={styles.ghostButtonText}>Skip for now</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.background,
    paddingHorizontal: 32, paddingTop: 100, paddingBottom: 60,
    alignItems: 'center', justifyContent: 'space-between',
  },
  icon: {
    width: 100, height: 100, backgroundColor: colors.surface,
    borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  iconEmoji: { fontSize: 44 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700', textAlign: 'center' },
  sub: { color: colors.textMuted, fontSize: 16, textAlign: 'center', lineHeight: 24 },
  actions: { width: '100%', gap: 12 },
  primaryButton: {
    backgroundColor: colors.accent, borderRadius: 14,
    paddingVertical: 18, alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
  ghostButton: { borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  ghostButtonText: { color: colors.textMuted, fontSize: 15 },
});
