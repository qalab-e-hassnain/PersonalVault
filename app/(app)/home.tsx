// Screen 5 — Home / Vault list
import { View, Text, StyleSheet, FlatList, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import type { ItemCategory, VaultItem } from '@/src/types';

const CATEGORY_CHIPS: { label: string; value: ItemCategory | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: '🏦 Bank', value: 'bank' },
  { label: '💳 Card', value: 'card' },
  { label: '🔑 Password', value: 'password' },
  { label: '📈 Investment', value: 'investment' },
  { label: '🏠 Property', value: 'property' },
  { label: '🪪 Identity', value: 'identity' },
  { label: '📄 Document', value: 'document' },
  { label: '📝 Note', value: 'note' },
];

export default function HomeScreen() {
  const router = useRouter();
  const items = useVaultStore((s) => s.items);

  const renderItem = ({ item }: { item: VaultItem }) => (
    <Pressable
      style={styles.itemRow}
      onPress={() => router.push(`/item/${item.id}`)}
    >
      <Text style={styles.itemTitle}>{item.title}</Text>
      <Text style={styles.itemCategory}>{item.category}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>Vault</Text>
        <Pressable onPress={() => router.push('/settings')}>
          <Text style={styles.settingsIcon}>⚙</Text>
        </Pressable>
      </View>

      {/* Search bar */}
      <Pressable onPress={() => router.push('/search')}>
        <View style={styles.searchBar} pointerEvents="none">
          <Text style={styles.searchPlaceholder}>Search your vault…</Text>
        </View>
      </Pressable>

      {/* Category chips */}
      {/* TODO Phase 2: horizontal ScrollView for chips */}
      <View style={styles.chips}>
        {CATEGORY_CHIPS.slice(0, 4).map((c) => (
          <View key={c.value} style={styles.chip}>
            <Text style={styles.chipText}>{c.label}</Text>
          </View>
        ))}
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Nothing here yet.</Text>
          <Text style={styles.emptySub}>
            Add your first item — a card, a password, anything you'd normally screenshot.
          </Text>
        </View>
      ) : (
        <FlatList
          data={items.filter((i) => !i.deletedAt)}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      )}

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => router.push('/item/new')}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 16,
  },
  logo: { color: colors.text, fontSize: 28, fontWeight: '800' },
  settingsIcon: { color: colors.textMuted, fontSize: 22 },
  searchBar: {
    marginHorizontal: 24,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchPlaceholder: { color: colors.textFaint, fontSize: 15 },
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 24, marginTop: 16 },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { color: colors.textMuted, fontSize: 13 },
  list: { paddingHorizontal: 24, paddingTop: 16 },
  itemRow: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  itemCategory: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyTitle: { color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  emptySub: { color: colors.textMuted, fontSize: 15, textAlign: 'center', marginTop: 12, lineHeight: 22 },
  fab: {
    position: 'absolute',
    bottom: 40,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabText: { color: colors.background, fontSize: 32, lineHeight: 36, fontWeight: '300' },
});
