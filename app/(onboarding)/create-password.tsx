// Screen 2 — Create master password
import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import * as Haptics from 'expo-haptics';
import { colors } from '@/src/constants';
import { initializeVault } from '@/src/auth/vaultService';
import { useAuthStore } from '@/src/stores/authStore';
import { scorePassword } from '@/src/utils/passwordHealth';
import { generatePassword } from '@/src/utils/passwordGenerator';

type FormValues = { password: string; confirm: string };

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = ['', colors.danger, colors.warning, colors.warning, colors.success];
const STRENGTH_BAR = [0, 1, 2, 3, 4];

export default function CreatePasswordScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>();
  const password = watch('password', '');

  const { strength, score } = scorePassword(password);
  const strengthIndex = ['very-weak', 'weak', 'fair', 'good', 'strong'].indexOf(strength) + (password ? 1 : 0);

  const onSubmit = async (data: FormValues) => {
    if (loading) return;
    setLoading(true);
    try {
      const { recoveryPhrase, recoverySalt } = await initializeVault(data.password);
      // Pass phrase + salt to next screen via navigation params
      router.push({ pathname: '/recovery-phrase', params: {
        phrase: recoveryPhrase.join(','),
        recoverySalt,
      }});
    } catch (err) {
      Alert.alert('Error', `Failed to create vault: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const suggestPassword = () => {
    const p = generatePassword({ length: 20, uppercase: true, lowercase: true, numbers: true, symbols: true });
    setValue('password', p);
    setValue('confirm', p);
    Haptics.selectionAsync().catch(() => {});
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Create your master password</Text>
      <Text style={styles.warning} accessibilityRole="alert">
        ⚠ We cannot reset this. Ever. If you forget it, your vault is gone. Write it down.
      </Text>

      <View style={styles.form}>
        <Controller
          control={control}
          name="password"
          rules={{ required: true, minLength: { value: 10, message: 'At least 10 characters' } }}
          render={({ field }) => (
            <TextInput
              style={styles.input}
              placeholder="Master password"
              placeholderTextColor={colors.textFaint}
              secureTextEntry
              onChangeText={field.onChange}
              value={field.value ?? ''}
              autoFocus
              accessibilityLabel="Master password"
              accessibilityHint="Enter your master password"
            />
          )}
        />
        {errors.password && <Text style={styles.error} accessibilityRole="alert">{errors.password.message}</Text>}

        {/* Strength meter */}
        {password.length > 0 && (
          <View accessibilityLabel={`Password strength: ${strength}`}>
            <View style={styles.strengthBar}>
              {STRENGTH_BAR.map((i) => (
                <View
                  key={i}
                  style={[styles.strengthSegment, i < strengthIndex && { backgroundColor: STRENGTH_COLORS[strengthIndex] ?? colors.border }]}
                />
              ))}
            </View>
            <Text style={[styles.strengthLabel, { color: STRENGTH_COLORS[strengthIndex] ?? colors.textMuted }]}>
              {STRENGTH_LABELS[strengthIndex]}
            </Text>
          </View>
        )}

        <Pressable style={styles.suggestButton} onPress={suggestPassword} accessibilityRole="button" accessibilityLabel="Suggest a strong password">
          <Text style={styles.suggestText}>Suggest a strong password</Text>
        </Pressable>

        <Controller
          control={control}
          name="confirm"
          rules={{
            required: 'Please confirm your password',
            validate: (v) => v === password || 'Passwords do not match',
          }}
          render={({ field }) => (
            <TextInput
              style={styles.input}
              placeholder="Confirm password"
              placeholderTextColor={colors.textFaint}
              secureTextEntry
              onChangeText={field.onChange}
              value={field.value ?? ''}
              accessibilityLabel="Confirm password"
            />
          )}
        />
        {errors.confirm && <Text style={styles.error} accessibilityRole="alert">{errors.confirm.message}</Text>}
      </View>

      <Pressable
        style={[styles.primaryButton, loading && { opacity: 0.7 }]}
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
        accessibilityRole="button"
        accessibilityLabel="Create vault"
        accessibilityState={{ disabled: loading }}
      >
        {loading
          ? <ActivityIndicator color={colors.background} />
          : <Text style={styles.primaryButtonText}>Create my vault</Text>}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 32, paddingTop: 80, paddingBottom: 60, gap: 20 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  warning: { color: colors.warning, fontSize: 14, lineHeight: 20 },
  form: { gap: 12 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 16,
    color: colors.text, fontSize: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  strengthBar: { flexDirection: 'row', gap: 4, marginTop: 8 },
  strengthSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  strengthLabel: { fontSize: 12, marginTop: 4, marginLeft: 2 },
  suggestButton: { alignSelf: 'flex-start', paddingVertical: 4 },
  suggestText: { color: colors.accent, fontSize: 14 },
  error: { color: colors.danger, fontSize: 13, marginLeft: 4 },
  primaryButton: {
    backgroundColor: colors.accent, borderRadius: 14,
    paddingVertical: 18, alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
});
