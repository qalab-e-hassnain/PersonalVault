// Screen 5 — Home / Vault list
import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import { useSettingsStore } from '@/src/stores/settingsStore';
import { getAllItems } from '@/src/db';
import { scheduleExpiryNotifications } from '@/src/notifications/expiryReminders';
import { analyzePasswords } from '@/src/utils/passwordHealth';
import { registerActivity } from '@/src/security/autoLock';
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/src/templates';
import type { ItemCategory, VaultItem } from '@/src/types';

const ALL_CATEGORIES: Array<{ label: string; value: ItemCategory | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: `${CATEGORY_ICONS.bank} Bank`, value: 'bank' },
  { label: `${CATEGORY_ICONS.card} Card`, value: 'card' },
  { label: `${CATEGORY_ICONS.password} Password`, value: 'password' },
  { label: `${CATEGORY_ICONS.investment} Investment`, value: 'investment' },
  { label: `${CATEGORY_ICONS.identity} Identity`, value: 'identity' },
  { label: `${CATEGORY_ICONS.property} Property`, value: 'property' },
  { label: `${CATEGORY_ICONS.document} Document`, value: 'document' },
  { label: `${CATEGORY_ICONS.note} Note`, value: 'note' },
];

const BACKUP_STALE_MS = 7 * 24 * 60 * 60 * 1000;

export default function HomeScreen() {
  const router = useRouter();
  const items = useVaultStore((s) => s.items);
  const setItems = useVaultStore((s) => s.setItems);
  const lastBackupAt = useSettingsStore((s) => s.lastBackupAt);
  const [filter, setFilter] = useState<ItemCategory | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [securityScore, setSecurityScore] = useState<number | null>(null);

  const backupIsStale = !lastBackupAt || Date.now() - lastBackupAt > BACKUP_STALE_MS;

  const loadItems = useCallback(async () => {
    try {
      const loaded = await getAllItems();
      setItems(loaded);
      // Schedule expiry reminders in the background
      scheduleExpiryNotifications(loaded).catch(() => {});
      // Compute security score
      const passwords = loaded.filter((i) => i.category === 'password' && !i.deletedAt);
      const pwItems = passwords.map((item) => ({
        id: item.id,
        title: item.title,
        password: item.fields.find((f) => f.label === 'Password')?.value ?? '',
        updatedAt: item.updatedAt,
      })).filter((p) => p.password);
      if (pwItems.length > 0) {
        const { overallScore } = analyzePasswords(pwItems);
        setSecurityScore(overallScore);
      }
    } catch {
      // DB might not be init'd (dev mode); ignore
    }
  }, []);

  useEffect(() => { loadItems(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadItems();
    setRefreshing(false);
  };

  const filtered = items.filter((i) =>
    !i.deletedAt && (filter === 'all' || i.category === filter)
  );

  const favorites = filtered.filter((i) => i.favorite);
  const rest = filtered.filter((i) => !i.favorite);

  const renderItem = ({ item }: { item: VaultItem }) => (
    <Pressable
      style={styles.itemRow}
      onPress={() => { registerActivity(); router.push(`/item/${item.id}`); }}
      onLongPress={() => Haptics.selectionAsync().catch(() => {})}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${CATEGORY_LABELS[item.category]}`}
    >
      <Text style={styles.itemIcon}>{CATEGORY_ICONS[item.category]}</Text>
      <View style={styles.itemMeta}>
        <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.itemCategory}>{CATEGORY_LABELS[item.category]}</Text>
      </View>
      {item.favorite && <Text style={styles.favoriteIcon} accessibilityLabel="Favorite">⭐</Text>}
    </Pressable>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>Vault</Text>
        <View style={styles.headerActions}>
          {backupIsStale && (
            <Pressable
              style={[styles.scoreChip, { backgroundColor: colors.warning + '33' }]}
              onPress={() => { registerActivity(); router.push('/settings/backup'); }}
              accessibilityRole="button"
              accessibilityLabel="Backup overdue — tap to back up"
            >
              <Text style={[styles.scoreText, { color: colors.warning }]}>☁ Backup</Text>
            </Pressable>
          )}
          {securityScore !== null && (
            <Pressable
              style={[styles.scoreChip, { backgroundColor: securityScore >= 80 ? colors.success + '33' : colors.warning + '33' }]}
              onPress={() => { registerActivity(); router.push('/settings/password-health'); }}
              accessibilityRole="button"
              accessibilityLabel={`Security score: ${securityScore}. Tap for details.`}
            >
              <Text style={[styles.scoreText, { color: securityScore >= 80 ? colors.success : colors.warning }]}>
                ⚡ {securityScore}
              </Text>
            </Pressable>
          )}
          <Pressable onPress={() => { registerActivity(); router.push('/settings'); }} accessibilityRole="button" accessibilityLabel="Settings">
            <Text style={styles.settingsIcon}>⚙</Text>
          </Pressable>
        </View>
      </View>

      {/* Search bar (tappable → search screen) */}
      <Pressable
        style={styles.searchBar}
        onPress={() => { registerActivity(); router.push('/search'); }}
        accessibilityRole="search"
        accessibilityLabel="Search your vault"
      >
        <Text style={styles.searchPlaceholder}>🔍 Search your vault…</Text>
      </Pressable>

      {/* Category chips */}
      <FlatList
        data={ALL_CATEGORIES}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(c) => c.value}
        contentContainerStyle={styles.chips}
        renderItem={({ item: cat }) => (
          <Pressable
            style={[styles.chip, filter === cat.value && styles.chipActive]}
            onPress={() => { setFilter(cat.value); registerActivity(); }}
            accessibilityRole="button"
            accessibilityLabel={`Filter by ${cat.label}`}
            accessibilityState={{ selected: filter === cat.value }}
          >
            <Text style={[styles.chipText, filter === cat.value && styles.chipTextActive]}>{cat.label}</Text>
          </Pressable>
        )}
      />

      {/* Items list */}
      {filtered.length === 0 ? (
        <View style={styles.empty} accessibilityRole="text">
          <Text style={styles.emptyTitle}>Nothing here yet.</Text>
          <Text style={styles.emptySub}>
            {items.length === 0
              ? "Add your first item — a card, a password, anything you'd normally screenshot."
              : `No items in "${filter}".`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={[...favorites, ...rest]}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB */}
      <Pressable
        style={styles.fab}
        onPress={() => { registerActivity(); router.push('/item/new'); }}
        accessibilityRole="button"
        accessibilityLabel="Add new item"
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 64, paddingBottom: 12,
  },
  logo: { color: colors.text, fontSize: 28, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scoreChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  scoreText: { fontSize: 13, fontWeight: '700' },
  settingsIcon: { color: colors.textMuted, fontSize: 22 },
  searchBar: {
    marginHorizontal: 24, backgroundColor: colors.surface,
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  searchPlaceholder: { color: colors.textFaint, fontSize: 15 },
  chips: { paddingHorizontal: 24, paddingVertical: 12, gap: 8 },
  chip: {
    backgroundColor: colors.surface, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textMuted, fontSize: 13 },
  chipTextActive: { color: colors.background, fontWeight: '600' },
  list: { paddingHorizontal: 24, paddingBottom: 100 },
  itemRow: {
    backgroundColor: colors.surface, borderRadius: 12,
    padding: 16, marginBottom: 8, borderWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  itemIcon: { fontSize: 22 },
  itemMeta: { flex: 1 },
  itemTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  itemCategory: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  favoriteIcon: { fontSize: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyTitle: { color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  emptySub: { color: colors.textMuted, fontSize: 15, textAlign: 'center', marginTop: 12, lineHeight: 22 },
  fab: {
    position: 'absolute', bottom: 40, right: 24,
    width: 60, height: 60, borderRadius: 30, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.accent, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  fabText: { color: colors.background, fontSize: 32, lineHeight: 36, fontWeight: '300' },
});
