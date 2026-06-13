// Screen 6 — Item detail: masked fields, tap-to-reveal (biometric), copy with 30s clear, delete, favorite
import { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Alert, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import { copyWithAutoClear } from '@/src/security/clipboard';
import { registerActivity } from '@/src/security/autoLock';
import { upsertItem, softDeleteItem } from '@/src/db';
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/src/templates';
import { generateTOTP, totpSecondsRemaining } from '@/src/utils/totp';
import type { VaultItem } from '@/src/types';

function TotpDisplay({ secret }: { secret: string }) {
  const [code, setCode] = useState('------');
  const [secondsLeft, setSecondsLeft] = useState(totpSecondsRemaining());
  const [copiedTotp, setCopiedTotp] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function refresh() {
      try {
        const c = await generateTOTP(secret);
        if (mounted) setCode(c);
      } catch {
        if (mounted) setCode('ERROR');
      }
    }

    refresh();
    const interval = setInterval(() => {
      if (!mounted) return;
      const remaining = totpSecondsRemaining();
      setSecondsLeft(remaining);
      if (remaining === 30) refresh();
    }, 1000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [secret]);

  const handleCopyTotp = () => {
    copyWithAutoClear(code);
    setCopiedTotp(true);
    Haptics.selectionAsync().catch(() => {});
    setTimeout(() => setCopiedTotp(false), 2000);
    registerActivity();
  };

  return (
    <View style={totpStyles.container}>
      <Text style={totpStyles.label}>TOTP CODE</Text>
      <View style={totpStyles.row}>
        <Text style={totpStyles.code}>{code.slice(0, 3)} {code.slice(3)}</Text>
        <Pressable
          style={[totpStyles.copyButton, copiedTotp && totpStyles.copyButtonDone]}
          onPress={handleCopyTotp}
          accessibilityRole="button"
          accessibilityLabel="Copy TOTP code"
        >
          <Text style={[totpStyles.copyText, copiedTotp && totpStyles.copyTextDone]}>
            {copiedTotp ? '✓' : 'Copy'}
          </Text>
        </Pressable>
      </View>
      <View style={totpStyles.progressBar}>
        <View style={[totpStyles.progressFill, { width: `${(secondsLeft / 30) * 100}%` as `${number}%` }]} />
      </View>
      <Text style={totpStyles.timer}>{secondsLeft}s</Text>
    </View>
  );
}

const totpStyles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceRaised, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: colors.accent + '44', marginTop: 4,
  },
  label: {
    color: colors.accent, fontSize: 10, textTransform: 'uppercase',
    letterSpacing: 1, marginBottom: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: 4, fontVariant: ['tabular-nums'] },
  copyButton: {
    backgroundColor: colors.surface, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6, minWidth: 54, alignItems: 'center',
  },
  copyButtonDone: { backgroundColor: colors.success + '33' },
  copyText: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  copyTextDone: { color: colors.success },
  progressBar: {
    height: 3, backgroundColor: colors.border, borderRadius: 2, marginTop: 12, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 2 },
  timer: { color: colors.textFaint, fontSize: 11, marginTop: 4, textAlign: 'right' },
});

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const item = useVaultStore((s) => s.items.find((i) => i.id === id));
  const storeUpsert = useVaultStore((s) => s.upsertItem);
  const storeRemove = useVaultStore((s) => s.removeItem);

  const [revealedFields, setRevealedFields] = useState<Set<number>>(new Set());
  const [copiedField, setCopiedField] = useState<number | null>(null);
  const [revealLoading, setRevealLoading] = useState<number | null>(null);

  const handleReveal = useCallback(async (index: number) => {
    if (revealedFields.has(index)) {
      setRevealedFields((prev) => { const s = new Set(prev); s.delete(index); return s; });
      return;
    }
    setRevealLoading(index);
    try {
      const supported = await LocalAuthentication.hasHardwareAsync();
      if (supported) {
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        if (enrolled) {
          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Reveal field',
            fallbackLabel: 'Use password',
          });
          if (!result.success) { setRevealLoading(null); return; }
        }
      }
      setRevealedFields((prev) => new Set(prev).add(index));
      Haptics.selectionAsync().catch(() => {});
      registerActivity();
    } catch {
      // biometrics unavailable — reveal directly
      setRevealedFields((prev) => new Set(prev).add(index));
    } finally {
      setRevealLoading(null);
    }
  }, [revealedFields]);

  const handleCopy = useCallback((value: string, index: number) => {
    if (!value) return;
    copyWithAutoClear(value);
    setCopiedField(index);
    Haptics.selectionAsync().catch(() => {});
    setTimeout(() => setCopiedField(null), 2000);
    registerActivity();
  }, []);

  const toggleFavorite = useCallback(async () => {
    if (!item) return;
    const updated: VaultItem = { ...item, favorite: !item.favorite, updatedAt: Date.now() };
    try {
      await upsertItem(updated);
      storeUpsert(updated);
    } catch {
      storeUpsert(updated); // optimistic
    }
  }, [item]);

  const handleDelete = useCallback(() => {
    if (!item) return;
    Alert.alert(
      'Move to trash?',
      `"${item.title}" will be deleted permanently after 30 days.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Move to trash',
          style: 'destructive',
          onPress: async () => {
            try {
              await softDeleteItem(item.id);
            } catch { /* offline ok */ }
            storeRemove(item.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
            router.back();
          },
        },
      ],
    );
  }, [item]);

  if (!item) {
    return (
      <View style={styles.container}>
        <Pressable style={styles.backButton} onPress={() => router.back()} accessibilityRole="button">
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <Text style={styles.notFound}>Item not found.</Text>
      </View>
    );
  }

  const activeFields = item.fields.filter((f) => f.value.length > 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable
            onPress={toggleFavorite}
            accessibilityRole="button"
            accessibilityLabel={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Text style={[styles.headerAction, { opacity: item.favorite ? 1 : 0.4 }]}>⭐</Text>
          </Pressable>
          <Pressable
            onPress={() => { registerActivity(); router.push(`/item/edit/${item.id}`); }}
            accessibilityRole="button"
            accessibilityLabel="Edit item"
          >
            <Text style={styles.headerAction}>Edit</Text>
          </Pressable>
          <Pressable onPress={handleDelete} accessibilityRole="button" accessibilityLabel="Delete item">
            <Text style={[styles.headerAction, { color: colors.danger }]}>Delete</Text>
          </Pressable>
        </View>
      </View>

      {/* Title */}
      <View style={styles.titleRow}>
        <Text style={styles.titleIcon}>{CATEGORY_ICONS[item.category]}</Text>
        <View>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.category}>{CATEGORY_LABELS[item.category]}</Text>
        </View>
      </View>

      {/* Fields */}
      <View style={styles.fields}>
        {activeFields.map((field, i) => {
          const isRevealed = revealedFields.has(i);
          const isLoading = revealLoading === i;
          const displayValue = field.masked && !isRevealed ? '••••••••' : field.value;
          const isCopied = copiedField === i;
          const isSeed = field.type === 'seed';

          return (
            <View key={i} style={styles.fieldCard}>
              <Text style={styles.fieldLabel}>{field.label}</Text>
              <View style={styles.fieldRow}>
                <Pressable
                  style={styles.fieldValueWrap}
                  onPress={() => field.masked && handleReveal(i)}
                  accessibilityRole={field.masked ? 'button' : 'text'}
                  accessibilityLabel={`${field.label}: ${field.masked && !isRevealed ? 'hidden, tap to reveal' : field.value}`}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <Text style={[styles.fieldValue, field.masked && !isRevealed && styles.fieldValueMasked]}>
                      {displayValue}
                    </Text>
                  )}
                  {field.masked && (
                    <Text style={styles.revealIcon} accessibilityLabel={isRevealed ? 'Hide' : 'Reveal'}>
                      {isRevealed ? '🙈' : '👁'}
                    </Text>
                  )}
                </Pressable>
                <Pressable
                  style={[styles.copyButton, isCopied && styles.copyButtonDone]}
                  onPress={() => {
                    if (field.masked && !isRevealed) {
                      handleReveal(i).then(() => handleCopy(field.value, i));
                    } else {
                      handleCopy(field.value, i);
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Copy ${field.label}`}
                >
                  <Text style={[styles.copyText, isCopied && styles.copyTextDone]}>
                    {isCopied ? '✓' : 'Copy'}
                  </Text>
                </Pressable>
              </View>
              {isSeed && isRevealed && <TotpDisplay secret={field.value} />}
            </View>
          );
        })}

        {activeFields.length === 0 && (
          <View style={styles.emptyFields}>
            <Text style={styles.emptyFieldsText}>No fields added yet. Tap Edit to add information.</Text>
          </View>
        )}
      </View>

      {/* Notes */}
      {item.notes.length > 0 && (
        <View style={styles.notesCard}>
          <Text style={styles.fieldLabel}>Notes</Text>
          <Text style={styles.notesText}>{item.notes}</Text>
        </View>
      )}

      <Text style={styles.meta}>
        Updated {new Date(item.updatedAt).toLocaleDateString()}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 80 },
  backButton: { marginBottom: 16 },
  backText: { color: colors.accent, fontSize: 17 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28,
  },
  headerActions: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  headerAction: { color: colors.accent, fontSize: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 28 },
  titleIcon: { fontSize: 36 },
  title: { color: colors.text, fontSize: 26, fontWeight: '700' },
  category: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  fields: { gap: 10 },
  fieldCard: {
    backgroundColor: colors.surface, borderRadius: 12,
    padding: 16, borderWidth: 1, borderColor: colors.border,
  },
  fieldLabel: {
    color: colors.textMuted, fontSize: 11, textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: 8,
  },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fieldValueWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  fieldValue: { color: colors.text, fontSize: 16, fontWeight: '500', flex: 1 },
  fieldValueMasked: { color: colors.textMuted, letterSpacing: 2 },
  revealIcon: { fontSize: 16 },
  copyButton: {
    backgroundColor: colors.surfaceRaised, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6, minWidth: 54, alignItems: 'center',
  },
  copyButtonDone: { backgroundColor: colors.success + '33' },
  copyText: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  copyTextDone: { color: colors.success },
  emptyFields: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 20,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  emptyFieldsText: { color: colors.textFaint, fontSize: 14 },
  notesCard: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 16,
    marginTop: 16, borderWidth: 1, borderColor: colors.border,
  },
  notesText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  meta: { color: colors.textFaint, fontSize: 12, textAlign: 'center', marginTop: 28 },
  notFound: { color: colors.textMuted, textAlign: 'center', marginTop: 100 },
});
