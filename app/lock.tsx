// Screen 11 — Lock screen (biometric prompt or password entry)
import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, FAILED_UNLOCK_LOCKOUT_AFTER } from '@/src/constants';
import { useAuthStore } from '@/src/stores/authStore';
import { useSettingsStore } from '@/src/stores/settingsStore';

export default function LockScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const setStatus = useAuthStore((s) => s.setStatus);
  const failedAttempts = useAuthStore((s) => s.failedAttempts);
  const incrementFailedAttempts = useAuthStore((s) => s.incrementFailedAttempts);
  const resetFailedAttempts = useAuthStore((s) => s.resetFailedAttempts);
  const biometricsEnabled = useSettingsStore((s) => s.biometricsEnabled);

  const isLockedOut = failedAttempts >= FAILED_UNLOCK_LOCKOUT_AFTER;
  // TODO Phase 3: exponential backoff timer after lockout

  const unlockWithPassword = async () => {
    if (!password || isLockedOut) return;
    setIsLoading(true);
    setError('');
    try {
      // TODO Phase 1: crypto.deriveMasterKey → unwrapVK → db.init(vk)
      setStatus('unlocked');
      resetFailedAttempts();
      router.replace('/home');
    } catch {
      incrementFailedAttempts();
      setError('Wrong password. Try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const unlockWithBiometrics = async () => {
    // TODO Phase 3: react-native-keychain biometric prompt → get VK → db.init(vk)
    setStatus('unlocked');
    router.replace('/home');
  };

  return (
    <View style={styles.container}>
      <View style={styles.lockIcon}>
        <Text style={styles.lockEmoji}>🔒</Text>
      </View>

      <Text style={styles.title}>Vault is locked</Text>

      {isLockedOut ? (
        <Text style={styles.lockoutText}>
          Too many failed attempts. Wait before trying again.
        </Text>
      ) : (
        <>
          <TextInput
            style={styles.input}
            placeholder="Master password"
            placeholderTextColor={colors.textFaint}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={unlockWithPassword}
            returnKeyType="go"
            autoFocus
          />

          {error.length > 0 && <Text style={styles.error}>{error}</Text>}

          {failedAttempts > 0 && !isLockedOut && (
            <Text style={styles.attemptsWarning}>
              {FAILED_UNLOCK_LOCKOUT_AFTER - failedAttempts} attempt
              {FAILED_UNLOCK_LOCKOUT_AFTER - failedAttempts === 1 ? '' : 's'} left before lockout
            </Text>
          )}

          <Pressable style={styles.primaryButton} onPress={unlockWithPassword} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={styles.primaryButtonText}>Unlock</Text>
            )}
          </Pressable>

          {biometricsEnabled && (
            <Pressable style={styles.biometricButton} onPress={unlockWithBiometrics}>
              <Text style={styles.biometricText}>Use Face ID / Fingerprint</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  lockIcon: {
    width: 90,
    height: 90,
    backgroundColor: colors.surface,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  lockEmoji: { fontSize: 40 },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', marginBottom: 8 },
  input: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  error: { color: colors.danger, fontSize: 14 },
  attemptsWarning: { color: colors.warning, fontSize: 13 },
  primaryButton: {
    width: '100%',
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
  biometricButton: { paddingVertical: 12 },
  biometricText: { color: colors.textMuted, fontSize: 15 },
  lockoutText: { color: colors.danger, fontSize: 15, textAlign: 'center' },
});
