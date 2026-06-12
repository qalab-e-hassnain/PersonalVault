export const AUTO_LOCK_MINUTES_DEFAULT = 1;
export const AUTO_LOCK_OPTIONS = [1, 5, 15, 30] as const;
export const CLIPBOARD_CLEAR_SECONDS = 30;
export const FAILED_UNLOCK_LOCKOUT_AFTER = 5;
export const BACKUP_KEEP_VERSIONS = 5;
export const TRASH_RETENTION_DAYS = 30;
export const ARGON2_MEMORY_KB = 65_536; // 64 MB
export const ARGON2_ITERATIONS = 3;
export const VAULT_KEY_BYTES = 32;
export const RECOVERY_PHRASE_WORD_COUNT = 12;
export const RECOVERY_PHRASE_CONFIRM_COUNT = 3;

export const colors = {
  background: '#0A0A0A',
  surface: '#141414',
  surfaceRaised: '#1E1E1E',
  border: '#2A2A2A',
  accent: '#A78BFA',
  accentDim: '#7C3AED',
  text: '#FFFFFF',
  textMuted: '#888888',
  textFaint: '#444444',
  danger: '#EF4444',
  success: '#22C55E',
  warning: '#F59E0B',
} as const;
