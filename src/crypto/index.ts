// Crypto module — Phase 1 implementation
// XChaCha20-Poly1305 (libsodium) + Argon2id KDF

export interface EncryptedValue {
  ciphertext: string; // base64
  nonce: string;      // base64 (24 bytes for XChaCha20)
}

export interface CryptoModule {
  /** Derive master key from password + salt using Argon2id */
  deriveMasterKey(password: string, salt: Uint8Array): Promise<Uint8Array>;
  /** Generate a random 256-bit vault key (CSPRNG) */
  generateVaultKey(): Uint8Array;
  /** Wrap (encrypt) vault key with master key */
  wrapKey(key: Uint8Array, wrappingKey: Uint8Array): EncryptedValue;
  /** Unwrap (decrypt) vault key with master key */
  unwrapKey(wrapped: EncryptedValue, wrappingKey: Uint8Array): Uint8Array;
  /** Encrypt arbitrary plaintext with vault key */
  encrypt(plaintext: Uint8Array, key: Uint8Array): EncryptedValue;
  /** Decrypt ciphertext with vault key */
  decrypt(encrypted: EncryptedValue, key: Uint8Array): Uint8Array;
  /** Generate cryptographically secure random bytes */
  randomBytes(length: number): Uint8Array;
  /** Generate BIP39-style 12-word recovery phrase */
  generateRecoveryPhrase(): string[];
  /** Derive key from recovery phrase (Argon2id, fixed salt in backup header) */
  deriveKeyFromPhrase(phrase: string[]): Promise<Uint8Array>;
}

// Placeholder — all methods throw until Phase 1 implementation
export const crypto: CryptoModule = {
  deriveMasterKey: () => Promise.reject(new Error('Phase 1: not implemented')),
  generateVaultKey: () => { throw new Error('Phase 1: not implemented'); },
  wrapKey: () => { throw new Error('Phase 1: not implemented'); },
  unwrapKey: () => { throw new Error('Phase 1: not implemented'); },
  encrypt: () => { throw new Error('Phase 1: not implemented'); },
  decrypt: () => { throw new Error('Phase 1: not implemented'); },
  randomBytes: () => { throw new Error('Phase 1: not implemented'); },
  generateRecoveryPhrase: () => { throw new Error('Phase 1: not implemented'); },
  deriveKeyFromPhrase: () => Promise.reject(new Error('Phase 1: not implemented')),
};
