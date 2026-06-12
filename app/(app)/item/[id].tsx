// Screen 6 — Item detail (masked fields, tap-to-reveal, copy buttons)
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors } from '@/src/constants';
import { useVaultStore } from '@/src/stores/vaultStore';

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const item = useVaultStore((s) => s.items.find((i) => i.id === id));

  if (!item) {
    return (
      <View style={styles.container}>
        <Text style={styles.notFound}>Item not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Pressable onPress={() => router.push(`/item/edit/${id}`)}>
          <Text style={styles.editButton}>Edit</Text>
        </Pressable>
      </View>

      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.category}>{item.category}</Text>

      <View style={styles.fields}>
        {item.fields.map((field, i) => (
          <View key={i} style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{field.label}</Text>
            <View style={styles.fieldValueRow}>
              {/* TODO Phase 3: biometric gate on tap-to-reveal */}
              <Text style={styles.fieldValue}>
                {field.masked ? '••••••••' : field.value}
              </Text>
              <Pressable style={styles.copyButton}>
                {/* TODO Phase 3: copy with 30s clipboard clear */}
                <Text style={styles.copyText}>Copy</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      {item.notes.length > 0 && (
        <View style={styles.notesBox}>
          <Text style={styles.notesLabel}>Notes</Text>
          <Text style={styles.notesText}>{item.notes}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 60 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  backButton: { color: colors.accent, fontSize: 17 },
  editButton: { color: colors.accent, fontSize: 17 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  category: { color: colors.textMuted, fontSize: 14, marginTop: 6, marginBottom: 28 },
  fields: { gap: 16 },
  fieldRow: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldLabel: { color: colors.textMuted, fontSize: 12, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 },
  fieldValueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fieldValue: { color: colors.text, fontSize: 16, fontWeight: '500', flex: 1 },
  copyButton: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  copyText: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  notesBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notesLabel: { color: colors.textMuted, fontSize: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 },
  notesText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  notFound: { color: colors.textMuted, textAlign: 'center', marginTop: 100 },
});
