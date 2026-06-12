// Screen 8 — Search (instant, local, titles only — never decrypted values)
import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import type { VaultItem } from '@/src/types';

export default function SearchScreen() {
  const router = useRouter();
  const items = useVaultStore((s) => s.items);
  const [query, setQuery] = useState('');

  const results = query.trim().length === 0
    ? []
    : items.filter(
        (i) =>
          !i.deletedAt &&
          i.title.toLowerCase().includes(query.toLowerCase())
        // Note: field labels can also be searched but NOT field values (encrypted)
      );

  const renderItem = ({ item }: { item: VaultItem }) => (
    <Pressable
      style={styles.resultRow}
      onPress={() => router.push(`/item/${item.id}`)}
    >
      <Text style={styles.resultTitle}>{item.title}</Text>
      <Text style={styles.resultCategory}>{item.category}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search…"
          placeholderTextColor={colors.textFaint}
          value={query}
          onChangeText={setQuery}
          autoFocus
          returnKeyType="search"
        />
        <Pressable onPress={() => router.back()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>

      {query.trim().length > 0 && results.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No results for "{query}"</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 16,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelText: { color: colors.accent, fontSize: 16 },
  list: { paddingHorizontal: 24 },
  resultRow: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  resultCategory: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  empty: { flex: 1, alignItems: 'center', paddingTop: 60 },
  emptyText: { color: colors.textMuted, fontSize: 15 },
});
