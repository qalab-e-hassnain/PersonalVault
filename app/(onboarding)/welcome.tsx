// Screen 1 — Welcome / value pitch (3 swipes)
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';

const SLIDES = [
  {
    headline: 'Your stuff.\nYour phone.\nNobody else.',
    sub: 'Everything sensitive — cards, passwords, IDs — encrypted and offline.',
  },
  {
    headline: 'Zero\nservers.',
    sub: "We don't have a backend. We literally can't see your data.",
  },
  {
    headline: 'Stop keeping\nyour CVV in\nNotes.',
    sub: 'One vault. Master password. You own it.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* TODO Phase 5: swipeable slides using react-native-reanimated */}
      <View style={styles.slide}>
        <Text style={styles.headline}>{SLIDES[0].headline}</Text>
        <Text style={styles.sub}>{SLIDES[0].sub}</Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.push('/create-password')}
        >
          <Text style={styles.primaryButtonText}>Create my vault</Text>
        </Pressable>
        <Pressable
          style={styles.ghostButton}
          onPress={() => router.push('/restore')}
        >
          <Text style={styles.ghostButtonText}>Restore existing vault</Text>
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
    justifyContent: 'space-between',
    paddingTop: 100,
    paddingBottom: 60,
  },
  slide: { flex: 1, justifyContent: 'center' },
  headline: { color: colors.text, fontSize: 44, fontWeight: '800', lineHeight: 52 },
  sub: { color: colors.textMuted, fontSize: 16, marginTop: 20, lineHeight: 24 },
  actions: { gap: 12 },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
  ghostButton: {
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  ghostButtonText: { color: colors.textMuted, fontSize: 15 },
});
