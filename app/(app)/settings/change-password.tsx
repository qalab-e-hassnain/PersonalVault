// Change master password
import { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '@/src/constants';
import { changePassword } from '@/src/auth/vaultService';
import { registerActivity } from '@/src/security/autoLock';
import { scorePassword, type PasswordStrength } from '@/src/utils/passwordHealth';

const STRENGTH_COLOR: Record<PasswordStrength, string> = {
  'very-weak': '#EF4444',
  weak: '#F59E0B',
  fair: '#F59E0B',
  good: '#22C55E',
  strong: '#22C55E',
};
const STRENGTH_LABEL: Record<PasswordStrength, string> = {
  'very-weak': 'Very weak',
  weak: 'Weak',
  fair: 'Fair',
  good: 'Good',
  strong: 'Strong',
};

export default function ChangePasswordScreen() {
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const scoreResult = next.length > 0 ? scorePassword(next) : null;
  const score = scoreResult
    ? { color: STRENGTH_COLOR[scoreResult.strength], label: STRENGTH_LABEL[scoreResult.strength] }
    : null;
  const mismatch = confirm.length > 0 && next !== confirm;
  const canSubmit = current.length > 0 && next.length >= 8 && next === confirm && !loading;

  const handleChange = async () => {
    if (!canSubmit) return;
    setLoading(true);
    try {
      await changePassword(current, next);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      registerActivity();
      Alert.alert('Password changed', 'Your master password has been updated.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert('Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Change password</Text>
        <View style={{ width: 50 }} />
      </View>

      <Text style={styles.description}>
        Enter your current master password, then choose a new one. Your vault key stays the same —
        only the password wrapping it changes.
      </Text>

      <Text style={styles.label}>Current password</Text>
      <TextInput
        style={styles.input}
        placeholder="Current master password"
        placeholderTextColor={colors.textFaint}
        secureTextEntry
        value={current}
        onChangeText={(t) => { setCurrent(t); registerActivity(); }}
        autoFocus
        accessibilityLabel="Current master password"
      />

      <Text style={styles.label}>New password</Text>
      <TextInput
        style={styles.input}
        placeholder="New master password (8+ characters)"
        placeholderTextColor={colors.textFaint}
        secureTextEntry
        value={next}
        onChangeText={(t) => { setNext(t); registerActivity(); }}
        accessibilityLabel="New master password"
      />
      {score !== null && (
        <View style={styles.scoreRow}>
          <View style={[styles.scoreDot, { backgroundColor: score.color }]} />
          <Text style={[styles.scoreLabel, { color: score.color }]}>{score.label}</Text>
        </View>
      )}

      <Text style={styles.label}>Confirm new password</Text>
      <TextInput
        style={[styles.input, mismatch && styles.inputError]}
        placeholder="Repeat new password"
        placeholderTextColor={colors.textFaint}
        secureTextEntry
        value={confirm}
        onChangeText={(t) => { setConfirm(t); registerActivity(); }}
        onSubmitEditing={handleChange}
        returnKeyType="done"
        accessibilityLabel="Confirm new master password"
      />
      {mismatch && (
        <Text style={styles.errorText} accessibilityRole="alert">Passwords do not match</Text>
      )}

      <Pressable
        style={[styles.button, !canSubmit && { opacity: 0.5 }]}
        onPress={handleChange}
        disabled={!canSubmit}
        accessibilityRole="button"
        accessibilityLabel="Change password"
      >
        {loading
          ? <ActivityIndicator color={colors.background} />
          : <Text style={styles.buttonText}>Change password</Text>}
      </Pressable>

      <Text style={styles.warning}>
        ⚠ Keep a copy of your recovery phrase. If you forget your new password, the recovery phrase
        is the only way to regain access.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60, gap: 12 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16,
  },
  backButton: { color: colors.accent, fontSize: 17, width: 50 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  description: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginBottom: 8 },
  label: { color: colors.textMuted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 8 },
  input: {
    backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16,
    color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border,
  },
  inputError: { borderColor: colors.danger },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4 },
  scoreDot: { width: 8, height: 8, borderRadius: 4 },
  scoreLabel: { fontSize: 12, fontWeight: '600' },
  errorText: { color: colors.danger, fontSize: 13, marginTop: -4 },
  button: {
    backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 18,
    alignItems: 'center', marginTop: 8,
  },
  buttonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
  warning: {
    color: colors.textFaint, fontSize: 12, lineHeight: 18,
    backgroundColor: colors.surface, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: colors.warning + '44',
  },
});
