// Screen 8 — Search (instant, local — searches titles and field labels, never decrypted values)
import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, FlatList, Pressable, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import { registerActivity } from '@/src/security/autoLock';
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/src/templates';
import type { VaultItem } from '@/src/types';

export default function SearchScreen() {
  const router = useRouter();
  const items = useVaultStore((s) => s.items);
  const [query, setQuery] = useState('');

  const results = query.trim().length < 1
    ? []
    : items.filter((i) => {
        if (i.deletedAt) return false;
        const q = query.toLowerCase();
        return (
          i.title.toLowerCase().includes(q) ||
          i.fields.some(
            (f) => f.label.toLowerCase().includes(q) || f.value.toLowerCase().includes(q),
          )
        );
      });

  const onPressItem = useCallback((item: VaultItem) => {
    registerActivity();
    router.push(`/item/${item.id}`);
  }, []);

  const renderItem = ({ item }: { item: VaultItem }) => (
    <Pressable
      style={styles.resultRow}
      onPress={() => onPressItem(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${CATEGORY_LABELS[item.category]}`}
    >
      <Text style={styles.resultIcon}>{CATEGORY_ICONS[item.category]}</Text>
      <View style={styles.resultMeta}>
        <Text style={styles.resultTitle}>{item.title}</Text>
        <Text style={styles.resultCategory}>{CATEGORY_LABELS[item.category]}</Text>
      </View>
      {item.favorite && <Text accessibilityLabel="Favorite">⭐</Text>}
    </Pressable>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search vault…"
          placeholderTextColor={colors.textFaint}
          value={query}
          onChangeText={(t) => { setQuery(t); registerActivity(); }}
          autoFocus
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search vault"
          accessibilityRole="search"
        />
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Cancel search"
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>

      {query.trim().length > 0 && results.length === 0 ? (
        <View style={styles.empty} accessibilityRole="text">
          <Text style={styles.emptyText}>No results for "{query}"</Text>
          <Text style={styles.emptySub}>Search checks titles, labels, and field values.</Text>
        </View>
      ) : query.trim().length === 0 ? (
        <View style={styles.empty} accessibilityRole="text">
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptySub}>Start typing to search your vault.</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 64, paddingBottom: 16, gap: 12,
  },
  searchInput: {
    flex: 1, backgroundColor: colors.surface,
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border,
  },
  cancelText: { color: colors.accent, fontSize: 16 },
  list: { paddingHorizontal: 24, paddingBottom: 40 },
  resultRow: {
    backgroundColor: colors.surface, borderRadius: 12,
    padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  resultIcon: { fontSize: 20 },
  resultMeta: { flex: 1 },
  resultTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  resultCategory: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', paddingTop: 60, paddingHorizontal: 40 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { color: colors.textMuted, fontSize: 16, textAlign: 'center' },
  emptySub: { color: colors.textFaint, fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 18 },
});
