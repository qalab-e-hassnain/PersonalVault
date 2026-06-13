// Trash — browse and restore soft-deleted items
import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { getDeletedItems, restoreItem, emptyTrash } from '@/src/db';
import { useVaultStore } from '@/src/stores/vaultStore';
import { registerActivity } from '@/src/security/autoLock';
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/src/templates';
import type { VaultItem } from '@/src/types';

export default function TrashScreen() {
  const router = useRouter();
  const [items, setItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const storeUpsert = useVaultStore((s) => s.upsertItem);
  const storeItems = useVaultStore((s) => s.items);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const deleted = await getDeletedItems();
      setItems(deleted);
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  const handleRestore = async (item: VaultItem) => {
    try {
      await restoreItem(item.id);
      const restored: VaultItem = { ...item, deletedAt: null, updatedAt: Date.now() };
      storeUpsert(restored);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      registerActivity();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  const handleEmptyTrash = () => {
    if (items.length === 0) { Alert.alert('Trash is already empty'); return; }
    Alert.alert(
      'Empty trash?',
      `Permanently delete all ${items.length} item${items.length > 1 ? 's' : ''}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              await emptyTrash();
              setItems([]);
              // Remove from store
              const { getAllItems } = await import('@/src/db');
              const all = await getAllItems();
              useVaultStore.getState().setItems(all);
              registerActivity();
            } catch (err) {
              Alert.alert('Error', (err as Error).message);
            }
          },
        },
      ],
    );
  };

  function daysUntilPurge(deletedAt: number): number {
    const purgeAt = deletedAt + 30 * 24 * 60 * 60 * 1000;
    return Math.max(0, Math.ceil((purgeAt - Date.now()) / (1000 * 60 * 60 * 24)));
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Trash</Text>
        <Pressable
          onPress={handleEmptyTrash}
          accessibilityRole="button"
          accessibilityLabel="Empty trash"
        >
          <Text style={styles.emptyButton}>Empty</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>🗑</Text>
          <Text style={styles.emptyText}>Trash is empty</Text>
          <Text style={styles.emptySub}>Deleted items appear here for 30 days before permanent removal.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.icon}>{CATEGORY_ICONS[item.category]}</Text>
              <View style={styles.meta}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemSub}>
                  {CATEGORY_LABELS[item.category]} · purges in {daysUntilPurge(item.deletedAt!)}d
                </Text>
              </View>
              <Pressable
                style={styles.restoreButton}
                onPress={() => handleRestore(item)}
                accessibilityRole="button"
                accessibilityLabel={`Restore ${item.title}`}
              >
                <Text style={styles.restoreText}>Restore</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 64, paddingBottom: 16,
  },
  backButton: { color: colors.accent, fontSize: 17, width: 50 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  emptyButton: { color: colors.danger, fontSize: 15, width: 50, textAlign: 'right' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { color: colors.textMuted, fontSize: 17, fontWeight: '600' },
  emptySub: { color: colors.textFaint, fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 18 },
  list: { paddingHorizontal: 24, paddingBottom: 40, gap: 8 },
  card: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  icon: { fontSize: 22 },
  meta: { flex: 1 },
  itemTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  itemSub: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  restoreButton: {
    backgroundColor: colors.surfaceRaised, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  restoreText: { color: colors.accent, fontSize: 13, fontWeight: '600' },
});
