// Screen — Password Health Dashboard (P0 gap item)
import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import { analyzePasswords } from '@/src/utils/passwordHealth';

interface Analysis {
  overallScore: number;
  weakTitles: string[];
  reusedGroups: string[][];
  oldTitles: string[];
}

export default function PasswordHealthScreen() {
  const router = useRouter();
  const items = useVaultStore((s) => s.items);
  const [result, setResult] = useState<Analysis | null>(null);

  useEffect(() => {
    const pwItems = items
      .filter((i) => i.category === 'password' && !i.deletedAt)
      .map((item) => ({
        id: item.id,
        title: item.title,
        password: item.fields.find((f) => f.label === 'Password')?.value ?? '',
        updatedAt: item.updatedAt,
      }))
      .filter((p) => p.password.length > 0);

    if (pwItems.length === 0) {
      setResult({ overallScore: 100, weakTitles: [], reusedGroups: [], oldTitles: [] });
      return;
    }

    const { overallScore, weak, reused, old } = analyzePasswords(pwItems);
    const idToTitle = Object.fromEntries(pwItems.map((p) => [p.id, p.title]));

    // Build reused groups from items that share the same password
    const pwToIds = new Map<string, string[]>();
    for (const p of pwItems) {
      const group = pwToIds.get(p.password) ?? [];
      group.push(p.id);
      pwToIds.set(p.password, group);
    }
    const reusedGroups = [...pwToIds.values()]
      .filter((g) => g.length > 1)
      .map((g) => g.map((id) => idToTitle[id] ?? id));

    setResult({
      overallScore,
      weakTitles: weak.map((id) => idToTitle[id] ?? id),
      reusedGroups,
      oldTitles: old.map((id) => idToTitle[id] ?? id),
    });
  }, [items]);

  const score = result?.overallScore ?? 0;
  const scoreColor = score >= 80 ? colors.success : score >= 50 ? colors.warning : colors.danger;
  const issueCount = (result?.weakTitles.length ?? 0) + (result?.reusedGroups.length ?? 0) + (result?.oldTitles.length ?? 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Password health</Text>
        <View style={{ width: 50 }} />
      </View>

      {/* Score */}
      <View style={[styles.scoreCard, { borderColor: scoreColor }]} accessibilityLabel={`Security score ${score} out of 100`}>
        <Text style={[styles.scoreNumber, { color: scoreColor }]}>{score}</Text>
        <Text style={styles.scoreLabel}>/ 100</Text>
        <Text style={styles.scoreDesc}>
          {score >= 80
            ? 'Great! Your passwords look strong.'
            : score >= 50
            ? 'Some improvements needed.'
            : 'Several issues found — review below.'}
        </Text>
      </View>

      {issueCount === 0 && result !== null ? (
        <View style={styles.allGood} accessibilityRole="text">
          <Text style={styles.allGoodEmoji}>✅</Text>
          <Text style={styles.allGoodText}>No issues found. Keep it up!</Text>
        </View>
      ) : null}

      {/* Weak */}
      {(result?.weakTitles.length ?? 0) > 0 && (
        <View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>⚠ Weak passwords</Text>
            <Text style={styles.sectionCount}>{result!.weakTitles.length}</Text>
          </View>
          <View style={styles.issueList}>
            {result!.weakTitles.map((title, i) => (
              <IssueRow key={i} title={title} tag="Weak" tagColor={colors.danger} last={i === result!.weakTitles.length - 1} />
            ))}
          </View>
        </View>
      )}

      {/* Reused */}
      {(result?.reusedGroups.length ?? 0) > 0 && (
        <View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>♻ Reused passwords</Text>
            <Text style={styles.sectionCount}>{result!.reusedGroups.length} group{result!.reusedGroups.length > 1 ? 's' : ''}</Text>
          </View>
          <View style={styles.issueList}>
            {result!.reusedGroups.map((group, gi) => (
              <IssueRow key={gi} title={group.join(' · ')} tag="Reused" tagColor={colors.warning} last={gi === result!.reusedGroups.length - 1} />
            ))}
          </View>
        </View>
      )}

      {/* Old */}
      {(result?.oldTitles.length ?? 0) > 0 && (
        <View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📅 Old passwords</Text>
            <Text style={styles.sectionCount}>{result!.oldTitles.length}</Text>
          </View>
          <View style={styles.issueList}>
            {result!.oldTitles.map((title, i) => (
              <IssueRow key={i} title={title} tag={'>6 months'} tagColor={colors.textMuted} last={i === result!.oldTitles.length - 1} />
            ))}
          </View>
        </View>
      )}

      <Text style={styles.hint}>
        This analysis runs entirely on your device. Passwords are never transmitted anywhere.
      </Text>
    </ScrollView>
  );
}

function IssueRow({ title, tag, tagColor, last }: { title: string; tag: string; tagColor: string; last: boolean }) {
  return (
    <View
      style={[styles.issueRow, !last && styles.issueRowBorder]}
      accessibilityRole="text"
      accessibilityLabel={`${title}: ${tag}`}
    >
      <Text style={styles.issueTitle} numberOfLines={1}>{title}</Text>
      <View style={[styles.issueTagWrap, { borderColor: tagColor + '44', backgroundColor: tagColor + '22' }]}>
        <Text style={[styles.issueTag, { color: tagColor }]}>{tag}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60, gap: 16 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8,
  },
  backButton: { color: colors.accent, fontSize: 17, width: 50 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  scoreCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 28,
    alignItems: 'center', borderWidth: 2, gap: 4,
  },
  scoreNumber: { fontSize: 64, fontWeight: '800' },
  scoreLabel: { color: colors.textMuted, fontSize: 18 },
  scoreDesc: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 8 },
  allGood: { alignItems: 'center', paddingVertical: 20 },
  allGoodEmoji: { fontSize: 48, marginBottom: 8 },
  allGoodText: { color: colors.text, fontSize: 17 },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4,
  },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sectionCount: { color: colors.textMuted, fontSize: 13 },
  issueList: {
    backgroundColor: colors.surface, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  issueRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  issueRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  issueTitle: { color: colors.text, fontSize: 15, flex: 1, marginRight: 8 },
  issueTagWrap: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  issueTag: { fontSize: 12, fontWeight: '600' },
  hint: {
    color: colors.textFaint, fontSize: 12, textAlign: 'center', lineHeight: 18,
  },
});
