// Screen 11 — Lock screen
import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors, FAILED_UNLOCK_LOCKOUT_AFTER } from '@/src/constants';
import { useAuthStore } from '@/src/stores/authStore';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { unlockWithPassword } from '@/src/auth/vaultService';
import { unlockWithBiometrics } from '@/src/security/biometrics';

// Exponential backoff: attempt N → wait 2^(N-5) * 30s
function lockoutSeconds(attempts: number): number {
  if (attempts < FAILED_UNLOCK_LOCKOUT_AFTER) return 0;
  return Math.pow(2, attempts - FAILED_UNLOCK_LOCKOUT_AFTER) * 30;
}

export default function LockScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const failedAttempts = useAuthStore((s) => s.failedAttempts);
  const incrementFailed = useAuthStore((s) => s.incrementFailedAttempts);
  const jailbroken = (useAuthStore.getState() as { jailbroken?: boolean }).jailbroken;
  const biometricsEnabled = useSettingsStore((s) => s.biometricsEnabled);

  const waitSeconds = lockoutSeconds(failedAttempts);

  // Countdown timer for lockout
  useEffect(() => {
    if (waitSeconds <= 0) { setCountdown(0); return; }
    setCountdown(waitSeconds);
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(interval); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [waitSeconds]);

  // Auto-trigger biometrics on mount
  useEffect(() => {
    if (biometricsEnabled && waitSeconds === 0) {
      handleBiometrics();
    }
  }, []);

  const handleUnlock = async () => {
    if (!password.trim() || loading || countdown > 0) return;
    setLoading(true);
    try {
      await unlockWithPassword(password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace('/home');
    } catch {
      incrementFailed();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometrics = async () => {
    if (biometricLoading || countdown > 0) return;
    setBiometricLoading(true);
    try {
      await unlockWithBiometrics();
      router.replace('/home');
    } catch {
      // Fall through to password
    } finally {
      setBiometricLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {jailbroken && (
        <View style={styles.jailbreakWarning} accessibilityRole="alert">
          <Text style={styles.jailbreakText}>⚠ Jailbreak/root detected. Proceed with caution.</Text>
        </View>
      )}

      <View style={styles.lockIcon} accessibilityLabel="Vault locked">
        <Text style={styles.lockEmoji}>🔒</Text>
      </View>
      <Text style={styles.title}>Vault is locked</Text>

      {countdown > 0 ? (
        <Text style={styles.lockoutText} accessibilityRole="alert">
          Too many failed attempts. Try again in {countdown}s.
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
            onSubmitEditing={handleUnlock}
            returnKeyType="go"
            autoFocus={!biometricsEnabled}
            accessibilityLabel="Master password"
          />

          {failedAttempts > 0 && failedAttempts < FAILED_UNLOCK_LOCKOUT_AFTER && (
            <Text style={styles.attemptsWarning} accessibilityRole="alert">
              {FAILED_UNLOCK_LOCKOUT_AFTER - failedAttempts} attempt{FAILED_UNLOCK_LOCKOUT_AFTER - failedAttempts === 1 ? '' : 's'} left
            </Text>
          )}

          <Pressable
            style={[styles.primaryButton, (loading || !password.trim()) && { opacity: 0.6 }]}
            onPress={handleUnlock}
            disabled={loading || !password.trim()}
            accessibilityRole="button"
            accessibilityLabel="Unlock vault"
          >
            {loading
              ? <ActivityIndicator color={colors.background} />
              : <Text style={styles.primaryButtonText}>Unlock</Text>}
          </Pressable>

          {biometricsEnabled && (
            <Pressable
              style={styles.biometricButton}
              onPress={handleBiometrics}
              disabled={biometricLoading}
              accessibilityRole="button"
              accessibilityLabel="Unlock with biometrics"
            >
              {biometricLoading
                ? <ActivityIndicator color={colors.accent} size="small" />
                : <Text style={styles.biometricText}>Use Face ID / Fingerprint</Text>}
            </Pressable>
          )}

          <Pressable
            onPress={() => router.push('/restore')}
            accessibilityRole="button"
            accessibilityLabel="Forgot password, restore from recovery phrase or backup"
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.background,
    paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center', gap: 16,
  },
  jailbreakWarning: {
    position: 'absolute', top: 60, left: 24, right: 24,
    backgroundColor: colors.danger + '22',
    borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.danger,
  },
  jailbreakText: { color: colors.danger, fontSize: 13, textAlign: 'center' },
  lockIcon: {
    width: 90, height: 90, backgroundColor: colors.surface,
    borderRadius: 24, alignItems: 'center', justifyContent: 'center',
    marginBottom: 8, borderWidth: 1, borderColor: colors.border,
  },
  lockEmoji: { fontSize: 40 },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', marginBottom: 8 },
  input: {
    width: '100%', backgroundColor: colors.surface,
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16,
    color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border,
  },
  attemptsWarning: { color: colors.warning, fontSize: 13 },
  lockoutText: { color: colors.danger, fontSize: 15, textAlign: 'center', fontVariant: ['tabular-nums'] },
  primaryButton: {
    width: '100%', backgroundColor: colors.accent,
    borderRadius: 14, paddingVertical: 18, alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
  biometricButton: { paddingVertical: 12 },
  biometricText: { color: colors.textMuted, fontSize: 15 },
  forgotText: { color: colors.textFaint, fontSize: 14, marginTop: 4 },
});
