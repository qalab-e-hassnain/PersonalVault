// Password health scoring — runs entirely on-device, no network calls.
// Checks: strength (length + entropy), duplication, age.

export type PasswordStrength = 'very-weak' | 'weak' | 'fair' | 'good' | 'strong';

export interface HealthScore {
  strength: PasswordStrength;
  score: number;     // 0–100
  isReused: boolean;
  isWeak: boolean;
  isOld: boolean;    // older than 180 days
  suggestions: string[];
}

// Simple entropy estimate — checks character set diversity + length
export function scorePassword(password: string): { strength: PasswordStrength; score: number } {
  if (!password) return { strength: 'very-weak', score: 0 };

  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;

  const entropy = password.length * Math.log2(poolSize || 1);

  let score = Math.min(100, Math.floor((entropy / 80) * 100));
  let strength: PasswordStrength;

  if (entropy < 28)       { strength = 'very-weak'; score = Math.min(score, 20); }
  else if (entropy < 60)  { strength = 'weak';      score = Math.min(score, 45); }
  else if (entropy < 80)  { strength = 'fair';      score = Math.min(score, 65); }
  else if (entropy < 110) { strength = 'good';      score = Math.min(score, 85); }
  else                    { strength = 'strong'; }

  return { strength, score };
}

export function analyzePasswords(
  items: Array<{ id: string; title: string; password: string; updatedAt: number }>,
): {
  overallScore: number;
  weak: string[];
  reused: string[];
  old: string[];
  byId: Record<string, HealthScore>;
} {
  const NOW = Date.now();
  const OLD_THRESHOLD_MS = 180 * 24 * 60 * 60 * 1000;

  const seen = new Map<string, string[]>();
  for (const item of items) {
    const existing = seen.get(item.password) ?? [];
    existing.push(item.id);
    seen.set(item.password, existing);
  }

  const byId: Record<string, HealthScore> = {};
  const weak: string[] = [];
  const reused: string[] = [];
  const old: string[] = [];

  for (const item of items) {
    const { strength, score } = scorePassword(item.password);
    const isReused = (seen.get(item.password)?.length ?? 0) > 1;
    const isWeak = strength === 'very-weak' || strength === 'weak';
    const isOld = NOW - item.updatedAt > OLD_THRESHOLD_MS;

    const suggestions: string[] = [];
    if (isWeak) suggestions.push('Use at least 16 characters with mixed types');
    if (isReused) suggestions.push('This password is used on another account');
    if (isOld) suggestions.push('Consider updating — last changed over 6 months ago');

    byId[item.id] = { strength, score, isReused, isWeak, isOld, suggestions };
    if (isWeak) weak.push(item.id);
    if (isReused) reused.push(item.id);
    if (isOld) old.push(item.id);
  }

  const scores = Object.values(byId).map((h) => h.score);
  const overallScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 100;

  return { overallScore, weak, reused, old, byId };
}
