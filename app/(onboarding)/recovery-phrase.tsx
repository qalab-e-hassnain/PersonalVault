// Screen 3 — Recovery phrase display + confirm 3 random words
import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, RECOVERY_PHRASE_WORD_COUNT, RECOVERY_PHRASE_CONFIRM_COUNT } from '@/src/constants';

// TODO Phase 1: replace with crypto.generateRecoveryPhrase()
const PLACEHOLDER_PHRASE = Array.from({ length: RECOVERY_PHRASE_WORD_COUNT }, (_, i) =>
  ['apple', 'bridge', 'castle', 'dragon', 'eagle', 'frost', 'glacier', 'harbor',
   'island', 'jungle', 'knight', 'lemon'][i] ?? `word${i + 1}`
);

export default function RecoveryPhraseScreen() {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(false);

  // TODO Phase 1: pick 3 random indices, prompt user to confirm them
  const onConfirm = () => {
    setConfirmed(true);
    // TODO: mark vault initialization complete in DB meta
    router.push('/biometrics');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Your recovery phrase</Text>
      <Text style={styles.sub}>
        Write these 12 words down and keep them somewhere safe. This is the{' '}
        <Text style={styles.bold}>only</Text> way to recover your vault if you forget your
        password.
      </Text>

      <View style={styles.grid}>
        {PLACEHOLDER_PHRASE.map((word, i) => (
          <View key={i} style={styles.wordCell}>
            <Text style={styles.wordIndex}>{i + 1}</Text>
            <Text style={styles.word}>{word}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.confirmHint}>
        You'll need to confirm {RECOVERY_PHRASE_CONFIRM_COUNT} random words next.
      </Text>

      <Pressable style={styles.primaryButton} onPress={onConfirm}>
        <Text style={styles.primaryButtonText}>I've saved my phrase</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    paddingHorizontal: 32,
    paddingTop: 80,
    paddingBottom: 60,
    gap: 20,
  },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  bold: { color: colors.text, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  wordCell: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '47%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  wordIndex: { color: colors.textFaint, fontSize: 11, width: 16 },
  word: { color: colors.text, fontSize: 15, fontWeight: '600' },
  confirmHint: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
});
