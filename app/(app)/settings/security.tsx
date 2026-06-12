// Screen — Security model whitepaper (P5 item: Settings → Security)
import { ScrollView, View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants';

const SECTIONS = [
  {
    title: 'Zero backend',
    body: 'Vault has no server infrastructure. We never receive your data. There is no account, no sync service, no analytics SDK that phones home. Every byte of your vault lives on your device.',
  },
  {
    title: 'Zero knowledge',
    body: 'Everything is encrypted before it touches storage. Your master password is never stored — only its Argon2id-derived key is used to wrap your vault key. If you forget your password, your vault is gone. We cannot recover it.',
  },
  {
    title: 'Key hierarchy',
    body: 'Master Password → Argon2id (64 MB RAM, 3 iterations) → Master Key → wraps Vault Key (XChaCha20-Poly1305, 32 bytes). The vault key encrypts every field value and the SQLCipher database. Recovery phrase provides an independent key path using the same algorithm.',
  },
  {
    title: 'Encryption details',
    body: 'Field-level encryption: XChaCha20-Poly1305 via libsodium. Each field gets a unique random nonce. The SQLCipher layer provides an additional AES-256-CBC layer over the entire database file. Two independent encryption layers protect your data at rest.',
  },
  {
    title: 'Biometrics',
    body: 'The vault key is stored in iOS Keychain (Secure Enclave) or Android Keystore with BIOMETRY_ANY access control. Biometric unlock retrieves the vault key directly — your master password is never involved. Biometrics can be disabled without losing your vault.',
  },
  {
    title: 'Clipboard',
    body: 'When you copy a field, the clipboard is automatically cleared after 30 seconds. This limits the window during which a malicious app could read the clipboard.',
  },
  {
    title: 'Screenshot protection',
    body: 'On Android, FLAG_SECURE prevents screenshots and app switcher previews. On iOS, a blur layer covers the screen in the app switcher. The lock screen and recovery phrase screens are both protected.',
  },
  {
    title: 'Auto-lock',
    body: 'The vault locks immediately when the app goes to background. An idle timer re-locks after your chosen interval (1–30 min). On lock, the vault key is zeroed from memory and the database is closed.',
  },
  {
    title: 'Backups',
    body: 'Backup files (.enc) are encrypted with your vault key and include the wrapped vault key for both the master password and recovery phrase paths. Without your credentials, a backup file is unreadable. Vault does not automatically backup to any cloud unless you explicitly enable it.',
  },
  {
    title: 'What we cannot do',
    body: "We cannot decrypt your vault. We cannot reset your password. We cannot recover your data if you lose your device and forget your master password and recovery phrase. This is by design — it's the only way to guarantee zero knowledge.",
  },
];

export default function SecurityScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Security model</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.badge} accessibilityRole="text">
        <Text style={styles.badgeText}>🔐 Open source — audit us</Text>
      </View>

      {SECTIONS.map((s, i) => (
        <View key={i} style={styles.section} accessibilityRole="text">
          <Text style={styles.sectionTitle}>{s.title}</Text>
          <Text style={styles.sectionBody}>{s.body}</Text>
        </View>
      ))}

      <Text style={styles.disclaimer}>
        Vault is not a bank. Not financial advice. We make no claim of PCI compliance,
        "bank-grade" security, or unbreakability. We use well-audited open-source cryptography
        and a privacy-first architecture. You are responsible for your master password and
        recovery phrase.
      </Text>
    </ScrollView>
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
  badge: {
    backgroundColor: colors.accent + '22', borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 16,
    borderWidth: 1, borderColor: colors.accent + '44', alignSelf: 'flex-start',
  },
  badgeText: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  section: {
    backgroundColor: colors.surface, borderRadius: 12,
    padding: 16, borderWidth: 1, borderColor: colors.border, gap: 8,
  },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  sectionBody: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  disclaimer: {
    color: colors.textFaint, fontSize: 12, textAlign: 'center',
    lineHeight: 18, marginTop: 8,
  },
});
