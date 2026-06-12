// Shared add/edit form — used by item/new.tsx (no id) and item/edit/[id].tsx
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import type { ItemCategory, VaultItem } from '@/src/types';
import { v4 as uuidv4 } from 'uuid';

const CATEGORIES: ItemCategory[] = [
  'bank', 'card', 'password', 'investment', 'property', 'document', 'identity', 'note',
];

interface Props {
  existingId?: string;
}

type FormValues = {
  title: string;
  category: ItemCategory;
  notes: string;
};

export default function AddEditItemForm({ existingId }: Props) {
  const router = useRouter();
  const existing = useVaultStore((s) =>
    existingId ? s.items.find((i) => i.id === existingId) : undefined
  );
  const upsertItem = useVaultStore((s) => s.upsertItem);

  const { control, handleSubmit, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      title: existing?.title ?? '',
      category: existing?.category ?? 'password',
      notes: existing?.notes ?? '',
    },
  });

  const selectedCategory = watch('category');

  const onSubmit = (data: FormValues) => {
    const now = Date.now();
    const item: VaultItem = {
      id: existing?.id ?? uuidv4(),
      category: data.category,
      title: data.title,
      fields: existing?.fields ?? [],
      notes: data.notes,
      favorite: existing?.favorite ?? false,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null,
    };
    // TODO Phase 2: field-level encryption before storing, via db.upsertItem
    upsertItem(item);
    router.back();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.cancelButton}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{existing ? 'Edit item' : 'New item'}</Text>
        <Pressable onPress={handleSubmit(onSubmit)}>
          <Text style={styles.saveButton}>Save</Text>
        </Pressable>
      </View>

      <Controller
        control={control}
        name="title"
        rules={{ required: 'Title is required' }}
        render={({ field }) => (
          <TextInput
            style={styles.input}
            placeholder="Title"
            placeholderTextColor={colors.textFaint}
            onChangeText={field.onChange}
            value={field.value}
            autoFocus
          />
        )}
      />
      {errors.title && <Text style={styles.error}>{errors.title.message}</Text>}

      <Text style={styles.sectionLabel}>Category</Text>
      <View style={styles.categoryGrid}>
        <Controller
          control={control}
          name="category"
          render={({ field }) =>
            CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                style={[styles.categoryChip, field.value === cat && styles.categoryChipActive]}
                onPress={() => field.onChange(cat)}
              >
                <Text
                  style={[styles.categoryChipText, field.value === cat && styles.categoryChipTextActive]}
                >
                  {cat}
                </Text>
              </Pressable>
            )) as unknown as React.ReactElement
          }
        />
      </View>

      {/* TODO Phase 2: render category-specific template fields */}
      <Text style={styles.sectionLabel}>Fields</Text>
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>
          Template fields for "{selectedCategory}" load here in Phase 2. Custom fields (+) also here.
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Notes</Text>
      <Controller
        control={control}
        name="notes"
        render={({ field }) => (
          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="Optional notes…"
            placeholderTextColor={colors.textFaint}
            onChangeText={field.onChange}
            value={field.value}
            multiline
            numberOfLines={4}
          />
        )}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60, gap: 12 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: '600' },
  cancelButton: { color: colors.textMuted, fontSize: 17 },
  saveButton: { color: colors.accent, fontSize: 17, fontWeight: '600' },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notesInput: { minHeight: 100, textAlignVertical: 'top' },
  error: { color: colors.danger, fontSize: 13, marginLeft: 4 },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 8,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  categoryChipText: { color: colors.textMuted, fontSize: 13 },
  categoryChipTextActive: { color: colors.background, fontWeight: '600' },
  placeholder: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  placeholderText: { color: colors.textFaint, fontSize: 13, textAlign: 'center' },
});
