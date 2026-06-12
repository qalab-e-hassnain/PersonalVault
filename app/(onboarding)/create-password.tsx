// Screen 2 — Create master password
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { colors } from '@/src/constants';

type FormValues = { password: string; confirm: string };

export default function CreatePasswordScreen() {
  const router = useRouter();
  const { control, handleSubmit, watch, formState: { errors } } = useForm<FormValues>();
  const password = watch('password', '');

  const strengthScore = Math.min(Math.floor(password.length / 4), 4);
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['', colors.danger, colors.warning, colors.warning, colors.success];

  const onSubmit = (_data: FormValues) => {
    // TODO Phase 1: derive master key, generate vault key, init DB
    router.push('/recovery-phrase');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create your master password</Text>
      <Text style={styles.warning}>
        ⚠ We cannot reset this. Ever. There is no "forgot password." Write it down.
      </Text>

      <View style={styles.form}>
        <Controller
          control={control}
          name="password"
          rules={{ required: true, minLength: 10 }}
          render={({ field }) => (
            <TextInput
              style={styles.input}
              placeholder="Master password"
              placeholderTextColor={colors.textFaint}
              secureTextEntry
              onChangeText={field.onChange}
              value={field.value}
              autoFocus
            />
          )}
        />

        {password.length > 0 && (
          <Text style={[styles.strength, { color: strengthColors[strengthScore] }]}>
            {strengthLabels[strengthScore]}
          </Text>
        )}

        <Controller
          control={control}
          name="confirm"
          rules={{
            required: true,
            validate: (v) => v === password || 'Passwords do not match',
          }}
          render={({ field }) => (
            <TextInput
              style={styles.input}
              placeholder="Confirm password"
              placeholderTextColor={colors.textFaint}
              secureTextEntry
              onChangeText={field.onChange}
              value={field.value}
            />
          )}
        />
        {errors.confirm && (
          <Text style={styles.error}>{errors.confirm.message}</Text>
        )}
      </View>

      <Pressable style={styles.primaryButton} onPress={handleSubmit(onSubmit)}>
        <Text style={styles.primaryButtonText}>Continue</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 32,
    paddingTop: 80,
    paddingBottom: 60,
    justifyContent: 'space-between',
  },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  warning: { color: colors.warning, fontSize: 14, marginTop: 16, lineHeight: 20 },
  form: { gap: 12 },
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
  strength: { fontSize: 13, marginLeft: 4 },
  error: { color: colors.danger, fontSize: 13, marginLeft: 4 },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
});
