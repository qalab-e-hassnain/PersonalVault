// Screen 1 — Welcome / value pitch (3 swipeable slides)
import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, Dimensions, NativeScrollEvent, NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SLIDES = [
  {
    emoji: '🔒',
    headline: 'Your stuff.\nYour phone.\nNobody else.',
    sub: 'Cards, passwords, IDs — all encrypted locally. Zero servers.',
  },
  {
    emoji: '🛰',
    headline: 'Zero\nbackend.',
    sub: "We don't have servers. We literally can't see your data — even if subpoenaed.",
  },
  {
    emoji: '📵',
    headline: 'Stop keeping\nyour CVV in\nNotes.',
    sub: 'One vault. One master password. Screenshot-free. You own it.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const [slide, setSlide] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setSlide(idx);
  };

  const goNext = () => {
    if (slide < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (slide + 1) * SCREEN_WIDTH, animated: true });
    }
  };

  const isLastSlide = slide === SLIDES.length - 1;

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        scrollEventThrottle={16}
        style={styles.slides}
        accessibilityRole="adjustable"
        accessibilityLabel="Welcome slides"
      >
        {SLIDES.map((s, i) => (
          <View key={i} style={styles.slide}>
            <Text style={styles.slideEmoji} accessibilityLabel={s.emoji}>{s.emoji}</Text>
            <Text style={styles.headline}>{s.headline}</Text>
            <Text style={styles.sub}>{s.sub}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Dot indicators */}
      <View style={styles.dots} accessibilityRole="none">
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, i === slide && styles.dotActive]}
            accessibilityLabel={`Slide ${i + 1} of ${SLIDES.length}`}
          />
        ))}
      </View>

      <View style={styles.actions}>
        {isLastSlide ? (
          <>
            <Pressable
              style={styles.primaryButton}
              onPress={() => router.push('/create-password')}
              accessibilityRole="button"
              accessibilityLabel="Create my vault"
            >
              <Text style={styles.primaryButtonText}>Create my vault</Text>
            </Pressable>
            <Pressable
              style={styles.ghostButton}
              onPress={() => router.push('/restore')}
              accessibilityRole="button"
              accessibilityLabel="Restore existing vault"
            >
              <Text style={styles.ghostButtonText}>Restore existing vault</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              style={styles.primaryButton}
              onPress={goNext}
              accessibilityRole="button"
              accessibilityLabel="Next slide"
            >
              <Text style={styles.primaryButtonText}>Next →</Text>
            </Pressable>
            <Pressable
              style={styles.ghostButton}
              onPress={() => router.push('/create-password')}
              accessibilityRole="button"
              accessibilityLabel="Skip to create vault"
            >
              <Text style={styles.ghostButtonText}>Skip</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.background,
    justifyContent: 'space-between', paddingBottom: 60,
  },
  slides: { flex: 1 },
  slide: {
    width: SCREEN_WIDTH,
    paddingHorizontal: 32,
    paddingTop: 100,
    justifyContent: 'center',
  },
  slideEmoji: { fontSize: 56, marginBottom: 24 },
  headline: { color: colors.text, fontSize: 44, fontWeight: '800', lineHeight: 52 },
  sub: { color: colors.textMuted, fontSize: 16, marginTop: 20, lineHeight: 24 },
  dots: {
    flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 16,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.accent, width: 20 },
  actions: { paddingHorizontal: 32, gap: 12 },
  primaryButton: {
    backgroundColor: colors.accent, borderRadius: 14,
    paddingVertical: 18, alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontSize: 17, fontWeight: '700' },
  ghostButton: { borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  ghostButtonText: { color: colors.textMuted, fontSize: 15 },
});
