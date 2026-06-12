import { generatePassword, generatePassphrase, DEFAULT_OPTIONS } from '@/src/utils/passwordGenerator';
import { scorePassword, analyzePasswords } from '@/src/utils/passwordHealth';

describe('generatePassword', () => {
  it('returns correct length', () => {
    expect(generatePassword({ ...DEFAULT_OPTIONS, length: 20 })).toHaveLength(20);
    expect(generatePassword({ ...DEFAULT_OPTIONS, length: 8 })).toHaveLength(8);
  });

  it('includes required character types', () => {
    const p = generatePassword({ ...DEFAULT_OPTIONS, length: 40 });
    expect(/[A-Z]/.test(p)).toBe(true);
    expect(/[a-z]/.test(p)).toBe(true);
    expect(/[0-9]/.test(p)).toBe(true);
    expect(/[^a-zA-Z0-9]/.test(p)).toBe(true);
  });

  it('generates unique passwords', () => {
    const passwords = Array.from({ length: 10 }, () => generatePassword());
    expect(new Set(passwords).size).toBe(10);
  });

  it('numbers-only mode works', () => {
    const p = generatePassword({ length: 6, uppercase: false, lowercase: false, numbers: true, symbols: false });
    expect(/^\d{6}$/.test(p)).toBe(true);
  });
});

describe('generatePassphrase', () => {
  it('returns correct word count', () => {
    expect(generatePassphrase(4).split('-')).toHaveLength(4);
    expect(generatePassphrase(6, '_').split('_')).toHaveLength(6);
  });
});

describe('scorePassword', () => {
  it('rates short weak passwords low', () => {
    expect(scorePassword('abc').strength).toBe('very-weak');
    expect(scorePassword('password').strength).toBe('weak');
  });

  it('rates strong passwords high', () => {
    const { strength } = scorePassword('xK9#mP2&vL5$nQ7@wA1!');
    expect(['good', 'strong']).toContain(strength);
  });
});

describe('analyzePasswords', () => {
  const items = [
    { id: 'a', title: 'Gmail', password: 'password123', updatedAt: Date.now() },
    { id: 'b', title: 'GitHub', password: 'password123', updatedAt: Date.now() },
    { id: 'c', title: 'AWS', password: 'xK9#mP2&vL5$nQ7@wA1!xK9#mP2', updatedAt: Date.now() },
  ];

  it('detects reused passwords', () => {
    const { reused } = analyzePasswords(items);
    expect(reused).toContain('a');
    expect(reused).toContain('b');
    expect(reused).not.toContain('c');
  });

  it('detects weak passwords', () => {
    const { weak } = analyzePasswords(items);
    expect(weak).toContain('a');
    expect(weak).toContain('b');
  });

  it('computes overall score', () => {
    const { overallScore } = analyzePasswords(items);
    expect(overallScore).toBeGreaterThan(0);
    expect(overallScore).toBeLessThanOrEqual(100);
  });
});
