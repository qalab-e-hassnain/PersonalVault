// Shared add/edit form — used by item/new.tsx (no existingId) and item/edit/[id].tsx
import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, ScrollView, Pressable,
  Modal, Switch, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import * as Haptics from 'expo-haptics';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';
import { upsertItem } from '@/src/db';
import { buildDefaultFields, CATEGORY_ICONS, CATEGORY_LABELS } from '@/src/templates';
import { generatePassword } from '@/src/utils/passwordGenerator';
import { registerActivity } from '@/src/security/autoLock';
import type { ItemCategory, VaultItem, ItemField, FieldType } from '@/src/types';
import { v4 as uuidv4 } from 'uuid';

const CATEGORIES: ItemCategory[] = [
  'bank', 'card', 'password', 'investment', 'property', 'document', 'identity', 'note',
];

interface Props { existingId?: string }

type FormValues = { title: string; category: ItemCategory; notes: string };

// ─── Password Generator Modal ─────────────────────────────────────────────────

interface GenOpts { length: number; symbols: boolean; numbers: boolean }

function PasswordGeneratorModal({
  visible, onClose, onSelect,
}: {
  visible: boolean; onClose: () => void; onSelect: (pw: string) => void;
}) {
  const [opts, setOpts] = useState<GenOpts>({ length: 20, symbols: true, numbers: true });
  const [preview, setPreview] = useState(() =>
    generatePassword({ length: 20, symbols: true, numbers: true, uppercase: true, lowercase: true })
  );

  const regen = useCallback((o: GenOpts) => {
    const p = generatePassword({ length: o.length, symbols: o.symbols, numbers: o.numbers, uppercase: true, lowercase: true });
    setPreview(p);
  }, []);

  const update = (patch: Partial<GenOpts>) => {
    const next = { ...opts, ...patch };
    setOpts(next);
    regen(next);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close password generator">
        <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.modalTitle}>Generate password</Text>

          <View style={styles.previewBox}>
            <Text style={styles.previewText} numberOfLines={1}>{preview}</Text>
            <Pressable onPress={() => regen(opts)} accessibilityRole="button" accessibilityLabel="Regenerate password">
              <Text style={styles.regenText}>↻</Text>
            </Pressable>
          </View>

          <View style={styles.genRow}>
            <Text style={styles.genLabel}>Length: {opts.length}</Text>
            <View style={styles.lengthControls}>
              {[12, 16, 20, 24, 32].map((l) => (
                <Pressable
                  key={l}
                  style={[styles.lengthChip, opts.length === l && styles.lengthChipActive]}
                  onPress={() => update({ length: l })}
                  accessibilityRole="button"
                  accessibilityLabel={`Length ${l}`}
                >
                  <Text style={[styles.lengthChipText, opts.length === l && styles.lengthChipTextActive]}>{l}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.genRow}>
            <Text style={styles.genLabel}>Symbols (!@#$)</Text>
            <Switch
              value={opts.symbols}
              onValueChange={(v) => update({ symbols: v })}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          </View>

          <View style={styles.genRow}>
            <Text style={styles.genLabel}>Numbers</Text>
            <Switch
              value={opts.numbers}
              onValueChange={(v) => update({ numbers: v })}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          </View>

          <Pressable
            style={styles.genSelectButton}
            onPress={() => { onSelect(preview); onClose(); Haptics.selectionAsync().catch(() => {}); }}
            accessibilityRole="button"
            accessibilityLabel="Use this password"
          >
            <Text style={styles.genSelectText}>Use this password</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Main Form ────────────────────────────────────────────────────────────────

export default function AddEditItemForm({ existingId }: Props) {
  const router = useRouter();
  const existing = useVaultStore((s) =>
    existingId ? s.items.find((i) => i.id === existingId) : undefined
  );
  const storeUpsert = useVaultStore((s) => s.upsertItem);

  const { control, handleSubmit, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      title: existing?.title ?? '',
      category: existing?.category ?? 'password',
      notes: existing?.notes ?? '',
    },
  });

  const selectedCategory = watch('category');
  const [fields, setFields] = useState<ItemField[]>(() =>
    existing?.fields?.length ? existing.fields : buildDefaultFields(existing?.category ?? 'password')
  );
  const [saving, setSaving] = useState(false);
  const [genForIndex, setGenForIndex] = useState<number | null>(null);

  // Rebuild fields when category changes (only for new items)
  const prevCategoryRef = { current: selectedCategory };
  if (!existing && prevCategoryRef.current !== selectedCategory) {
    prevCategoryRef.current = selectedCategory;
  }

  const onCategoryChange = useCallback((cat: ItemCategory, onChange: (v: ItemCategory) => void) => {
    onChange(cat);
    if (!existing) {
      setFields(buildDefaultFields(cat));
    }
  }, [existing]);

  const updateField = useCallback((index: number, value: string) => {
    setFields((prev) => {
      const next = [...prev];
      next[index] = { ...next[index]!, value };
      return next;
    });
    registerActivity();
  }, []);

  const addCustomField = useCallback(() => {
    const newField: ItemField = { label: 'Custom field', value: '', type: 'text', masked: false };
    setFields((prev) => [...prev, newField]);
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const removeField = useCallback((index: number) => {
    setFields((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const onSubmit = async (data: FormValues) => {
    if (saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      const item: VaultItem = {
        id: existing?.id ?? uuidv4(),
        category: data.category,
        title: data.title.trim(),
        fields,
        notes: data.notes,
        favorite: existing?.favorite ?? false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        deletedAt: null,
      };
      await upsertItem(item);
      storeUpsert(item);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.back();
    } catch (err) {
      Alert.alert('Save failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Cancel">
          <Text style={styles.cancelButton}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{existing ? 'Edit item' : 'New item'}</Text>
        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Save item"
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Text style={styles.saveButton}>Save</Text>
          )}
        </Pressable>
      </View>

      {/* Title */}
      <Controller
        control={control}
        name="title"
        rules={{ required: 'Title is required' }}
        render={({ field }) => (
          <TextInput
            style={[styles.input, errors.title && styles.inputError]}
            placeholder="Title"
            placeholderTextColor={colors.textFaint}
            onChangeText={(t) => { field.onChange(t); registerActivity(); }}
            value={field.value}
            autoFocus={!existing}
            accessibilityLabel="Item title"
          />
        )}
      />
      {errors.title && <Text style={styles.error}>{errors.title.message}</Text>}

      {/* Category */}
      <Text style={styles.sectionLabel}>Category</Text>
      <Controller
        control={control}
        name="category"
        render={({ field }) => (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                style={[styles.categoryChip, field.value === cat && styles.categoryChipActive]}
                onPress={() => onCategoryChange(cat, field.onChange)}
                accessibilityRole="button"
                accessibilityLabel={CATEGORY_LABELS[cat]}
                accessibilityState={{ selected: field.value === cat }}
              >
                <Text style={styles.categoryIcon}>{CATEGORY_ICONS[cat]}</Text>
                <Text style={[styles.categoryChipText, field.value === cat && styles.categoryChipTextActive]}>
                  {CATEGORY_LABELS[cat]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      />

      {/* Fields */}
      <Text style={styles.sectionLabel}>Fields</Text>
      {fields.map((field, i) => (
        <View key={i} style={styles.fieldCard}>
          <View style={styles.fieldHeader}>
            <Text style={styles.fieldLabel}>{field.label}</Text>
            <View style={styles.fieldHeaderActions}>
              {field.type === 'password' && (
                <Pressable
                  onPress={() => setGenForIndex(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Generate password for ${field.label}`}
                >
                  <Text style={styles.fieldActionText}>Generate</Text>
                </Pressable>
              )}
              {i >= (existing?.fields?.length ?? buildDefaultFields(selectedCategory).length) && (
                <Pressable
                  onPress={() => removeField(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${field.label}`}
                >
                  <Text style={[styles.fieldActionText, { color: colors.danger }]}>Remove</Text>
                </Pressable>
              )}
            </View>
          </View>
          <TextInput
            style={[styles.input, styles.fieldInput]}
            value={field.value}
            onChangeText={(v) => updateField(i, v)}
            placeholder={field.type === 'password' ? 'Enter or generate a password' : `Enter ${field.label.toLowerCase()}`}
            placeholderTextColor={colors.textFaint}
            secureTextEntry={field.type === 'password'}
            keyboardType={field.type === 'number' ? 'numeric' : field.type === 'url' ? 'url' : 'default'}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel={field.label}
          />
        </View>
      ))}

      {/* Add custom field */}
      <Pressable
        style={styles.addFieldButton}
        onPress={addCustomField}
        accessibilityRole="button"
        accessibilityLabel="Add custom field"
      >
        <Text style={styles.addFieldText}>+ Add custom field</Text>
      </Pressable>

      {/* Notes */}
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
            textAlignVertical="top"
            accessibilityLabel="Notes"
          />
        )}
      />

      {/* Password generator modal */}
      {genForIndex !== null && (
        <PasswordGeneratorModal
          visible
          onClose={() => setGenForIndex(null)}
          onSelect={(pw) => { updateField(genForIndex, pw); setGenForIndex(null); }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 80, gap: 12 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16,
  },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: '600' },
  cancelButton: { color: colors.textMuted, fontSize: 17 },
  saveButton: { color: colors.accent, fontSize: 17, fontWeight: '600' },
  input: {
    backgroundColor: colors.surface, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border,
  },
  inputError: { borderColor: colors.danger },
  fieldInput: { paddingVertical: 12 },
  notesInput: { minHeight: 100, textAlignVertical: 'top' },
  error: { color: colors.danger, fontSize: 13, marginLeft: 4 },
  sectionLabel: {
    color: colors.textMuted, fontSize: 11, textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 8,
  },
  categoryRow: { gap: 8, paddingVertical: 4 },
  categoryChip: {
    backgroundColor: colors.surface, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  categoryChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  categoryIcon: { fontSize: 14 },
  categoryChipText: { color: colors.textMuted, fontSize: 13 },
  categoryChipTextActive: { color: colors.background, fontWeight: '600' },
  fieldCard: {
    backgroundColor: colors.surface, borderRadius: 12,
    padding: 14, borderWidth: 1, borderColor: colors.border, gap: 8,
  },
  fieldHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fieldLabel: { color: colors.textMuted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  fieldHeaderActions: { flexDirection: 'row', gap: 12 },
  fieldActionText: { color: colors.accent, fontSize: 13 },
  addFieldButton: {
    paddingVertical: 14, alignItems: 'center',
    borderRadius: 12, borderWidth: 1, borderColor: colors.border,
    borderStyle: 'dashed',
  },
  addFieldText: { color: colors.textMuted, fontSize: 15 },
  // Password generator modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 28, gap: 16,
  },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '700', marginBottom: 4 },
  previewBox: {
    backgroundColor: colors.background, borderRadius: 12,
    padding: 16, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: colors.border, gap: 12,
  },
  previewText: { flex: 1, color: colors.text, fontSize: 15, fontFamily: 'Courier' },
  regenText: { color: colors.accent, fontSize: 22 },
  genRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  genLabel: { color: colors.text, fontSize: 15 },
  lengthControls: { flexDirection: 'row', gap: 6 },
  lengthChip: {
    backgroundColor: colors.background, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: colors.border,
  },
  lengthChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  lengthChipText: { color: colors.textMuted, fontSize: 13 },
  lengthChipTextActive: { color: colors.background, fontWeight: '600' },
  genSelectButton: {
    backgroundColor: colors.accent, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  genSelectText: { color: colors.background, fontSize: 17, fontWeight: '700' },
});
