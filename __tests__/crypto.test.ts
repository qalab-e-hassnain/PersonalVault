// Phase 1 gate: crypto round-trip tests using real Argon2id + XChaCha20 via libsodium-wrappers mock
import { initCrypto, generateVaultKey, generateKDFSalt, deriveMasterKey, wrapVaultKey, unwrapVaultKey, encryptData, decryptData, encryptField, decryptField, generateRecoveryPhrase, deriveKeyFromPhrase, randomBytes } from '@/src/crypto';
import { VAULT_KEY_BYTES, RECOVERY_PHRASE_WORD_COUNT } from '@/src/constants';

beforeAll(async () => { await initCrypto(); }, 30_000);

describe('randomBytes', () => {
  it('returns correct length', () => {
    expect(randomBytes(32).length).toBe(32);
    expect(randomBytes(16).length).toBe(16);
  });
  it('produces different values each call', () => {
    const a = randomBytes(16);
    const b = randomBytes(16);
    const toHex = (u: Uint8Array) => Array.from(u).map((b) => b.toString(16).padStart(2, '0')).join('');
    expect(toHex(a)).not.toBe(toHex(b));
  });
});

describe('vault key generation', () => {
  it('generates 32 bytes', () => { expect(generateVaultKey().length).toBe(VAULT_KEY_BYTES); });
  it('each call produces a different key', () => {
    expect(generateVaultKey()).not.toEqual(generateVaultKey());
  });
});

describe('Argon2id KDF (deriveMasterKey)', () => {
  it('derives same key for same password + salt', async () => {
    const salt = generateKDFSalt();
    const k1 = await deriveMasterKey('correct-horse-battery', salt);
    const k2 = await deriveMasterKey('correct-horse-battery', salt);
    expect(k1).toEqual(k2);
  }, 30_000);

  it('derives different key for different password', async () => {
    const salt = generateKDFSalt();
    const k1 = await deriveMasterKey('password-a', salt);
    const k2 = await deriveMasterKey('password-b', salt);
    expect(k1).not.toEqual(k2);
  }, 30_000);

  it('derives different key for different salt', async () => {
    const k1 = await deriveMasterKey('same-pass', generateKDFSalt());
    const k2 = await deriveMasterKey('same-pass', generateKDFSalt());
    expect(k1).not.toEqual(k2);
  }, 30_000);
});

describe('XChaCha20-Poly1305 encrypt/decrypt round-trip', () => {
  let vaultKey: Uint8Array;
  beforeAll(() => { vaultKey = generateVaultKey(); });

  it('decrypts to original plaintext', () => {
    const plain = new TextEncoder().encode('Super secret data 🔒');
    const enc = encryptData(plain, vaultKey);
    const dec = decryptData(enc, vaultKey);
    expect(new TextDecoder().decode(dec)).toBe('Super secret data 🔒');
  });

  it('throws on tampered ciphertext', () => {
    const enc = encryptData(new TextEncoder().encode('data'), vaultKey);
    const tampered = { ...enc, ciphertext: enc.ciphertext.slice(0, -4) + 'AAAA' };
    expect(() => decryptData(tampered, vaultKey)).toThrow();
  });

  it('throws on wrong key', () => {
    const enc = encryptData(new TextEncoder().encode('data'), vaultKey);
    expect(() => decryptData(enc, generateVaultKey())).toThrow();
  });

  it('produces different ciphertexts for same plaintext (unique nonces)', () => {
    const plain = new TextEncoder().encode('same plain');
    const e1 = encryptData(plain, vaultKey);
    const e2 = encryptData(plain, vaultKey);
    expect(e1.ciphertext).not.toBe(e2.ciphertext);
    expect(e1.nonce).not.toBe(e2.nonce);
  });
});

describe('vault key wrap/unwrap', () => {
  it('round-trips vault key', async () => {
    const vk = generateVaultKey();
    const salt = generateKDFSalt();
    const mk = await deriveMasterKey('my-master-pass', salt);
    const wrapped = wrapVaultKey(vk, mk);
    const unwrapped = unwrapVaultKey(wrapped, mk);
    expect(unwrapped).toEqual(vk);
  }, 30_000);

  it('fails with wrong master key', async () => {
    const vk = generateVaultKey();
    const salt = generateKDFSalt();
    const mk = await deriveMasterKey('correct', salt);
    const wrapped = wrapVaultKey(vk, mk);
    const wrongMK = await deriveMasterKey('wrong', salt);
    expect(() => unwrapVaultKey(wrapped, wrongMK)).toThrow();
  }, 30_000);
});

describe('field-level encryption', () => {
  it('round-trips a string field', () => {
    const key = generateVaultKey();
    const enc = encryptField('4111 1111 1111 1111', key);
    expect(decryptField(enc, key)).toBe('4111 1111 1111 1111');
  });

  it('handles empty string', () => {
    const key = generateVaultKey();
    expect(decryptField(encryptField('', key), key)).toBe('');
  });

  it('handles unicode', () => {
    const key = generateVaultKey();
    expect(decryptField(encryptField('پاس ورڈ 🔑', key), key)).toBe('پاس ورڈ 🔑');
  });
});

describe('recovery phrase', () => {
  it('generates 12 words', () => {
    const phrase = generateRecoveryPhrase();
    expect(phrase).toHaveLength(RECOVERY_PHRASE_WORD_COUNT);
    expect(phrase.every((w) => typeof w === 'string' && w.length > 0)).toBe(true);
  });

  it('each phrase is unique', () => {
    const a = generateRecoveryPhrase().join(' ');
    const b = generateRecoveryPhrase().join(' ');
    expect(a).not.toBe(b);
  });

  it('derives same key from same phrase + salt', async () => {
    const phrase = generateRecoveryPhrase();
    const salt = generateKDFSalt();
    const k1 = await deriveKeyFromPhrase(phrase, salt);
    const k2 = await deriveKeyFromPhrase(phrase, salt);
    expect(k1).toEqual(k2);
  }, 30_000);

  it('recovery phrase can unlock vault key', async () => {
    const vk = generateVaultKey();
    const salt = generateKDFSalt();
    const phrase = generateRecoveryPhrase();
    const rk = await deriveKeyFromPhrase(phrase, salt);
    const wrapped = wrapVaultKey(vk, rk);
    const unwrapped = unwrapVaultKey(wrapped, rk);
    expect(unwrapped).toEqual(vk);
  }, 30_000);
});
