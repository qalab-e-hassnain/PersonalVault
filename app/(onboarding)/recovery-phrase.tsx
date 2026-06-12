// Screen 3 — Recovery phrase display + confirm 3 random words
import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors, RECOVERY_PHRASE_CONFIRM_COUNT } from '@/src/constants';

export default function RecoveryPhraseScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phrase: string; recoverySalt: string }>();
  const phrase = params.phrase?.split(',') ?? [];

  // Pick 3 random indices to confirm
  const [confirmIndices] = useState(() => {
    const indices = Array.from({ length: phrase.length }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j]!, indices[i]!];
    }
    return indices.slice(0, RECOVERY_PHRASE_CONFIRM_COUNT).sort((a, b) => a - b);
  });

  const [step, setStep] = useState<'view' | 'confirm'>('view');
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [error, setError] = useState('');

  const checkConfirmation = useCallback(() => {
    for (const idx of confirmIndices) {
      if (answers[idx]?.trim().toLowerCase() !== phrase[idx]?.toLowerCase()) {
        setError(`Word ${idx + 1} is incorrect. Check your phrase.`);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        return;
      }
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.push('/biometrics');
  }, [answers, confirmIndices, phrase]);

  if (step === 'confirm') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Confirm your phrase</Text>
        <Text style={styles.sub}>Fill in words {confirmIndices.map((i) => i + 1).join(', ')} from your recovery phrase.</Text>
        <View style={styles.confirmFields}>
          {confirmIndices.map((idx) => (
            <View key={idx} style={styles.confirmRow}>
              <Text style={styles.confirmIndex}>{idx + 1}.</Text>
              <TextInput
                style={styles.confirmInput}
                placeholder={`Word ${idx + 1}`}
                placeholderTextColor={colors.textFaint}
                value={answers[idx] ?? ''}
                onChangeText={(t) => setAnswers((prev) => ({ ...prev, [idx]: t }))}
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel={`Recovery word ${idx + 1}`}
              />
            </View>
          ))}
        </View>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <Pressable style={styles.primaryButton} onPress={checkConfirmation} accessibilityRole="button">
          <Text style={styles.primaryButtonText}>Confirm</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Your recovery phrase</Text>
      <Text style={styles.sub}>
        Write these {phrase.length} words down and keep them somewhere safe. This is the{' '}
        <Text style={styles.bold}>only</Text> way to recover your vault if you forget your password.
      </Text>

      <View style={styles.grid}>
        {phrase.map((word, i) => (
          <View key={i} style={styles.wordCell} accessibilityLabel={`Word ${i + 1}: ${word}`}>
            <Text style={styles.wordIndex}>{i + 1}</Text>
            <Text style={styles.word}>{word}</Text>
          </View>
        ))}
      </View>

      <View style={styles.warningBox}>
        <Text style={styles.warningText}>
          📸 Screenshots are blocked. Write this down on paper. Do not store it digitally.
        </Text>
      </View>

      <Pressable
        style={styles.primaryButton}
        onPress={() => setStep('confirm')}
        accessibilityRole="button"
        accessibilityLabel="I have saved my recovery phrase"
      >
        <Text style={styles.primaryButtonText}>I've written it down →</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 32, paddingTop: 80, paddingBottom: 60, gap: 20 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  bold: { color: colors.text, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  wordCell: {
    backgroundColor: colors.surface, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    width: '47%', borderWidth: 1, borderColor: colors.border,
  },
  wordIndex: { color: colors.textFaint, fontSize: 11, width: 18 },
  word: { color: colors.text, fontSize: 15, fontWeight: '600' },
  warningBox: {
    backgroundColor: colors.surface, borderRadius: 12,
    padding: 16, borderWidth: 1, borderColor: colors.warning,
  },
  warningText: { color: colors.warning, fontSize: 13, lineHeight: 20 },
  confirmFields: { gap: 12 },
  confirmRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  confirmIndex: { color: colors.textMuted, fontSize: 16, width: 28, textAlign: 'right' },
  confirmInput: {
    flex: 1, backgroundColor: colors.surface,
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    color: colors.text, fontSize: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  error: { color: colors.danger, fontSize: 14 },
  primaryButton: {
    backgroundColor: colors.accent, borderRadius: 14,
    paddingVertical: 18, alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
});
