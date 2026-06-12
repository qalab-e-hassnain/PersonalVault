// Crypto module — XChaCha20-Poly1305 (libsodium) + Argon2id KDF
// All functions throw synchronously; async wrappers handle libsodium init.

import {
  ready,
  randombytes_buf,
  crypto_pwhash,
  crypto_pwhash_SALTBYTES,
  crypto_pwhash_ALG_ARGON2ID13,
  crypto_pwhash_OPSLIMIT_INTERACTIVE,
  crypto_pwhash_MEMLIMIT_INTERACTIVE,
  crypto_aead_xchacha20poly1305_ietf_encrypt,
  crypto_aead_xchacha20poly1305_ietf_decrypt,
  crypto_aead_xchacha20poly1305_ietf_KEYBYTES,
  crypto_aead_xchacha20poly1305_ietf_NPUBBYTES,
  from_base64,
  to_base64,
  base64_variants,
} from 'react-native-libsodium';
import { BIP39_WORDLIST } from './bip39';
import { ARGON2_ITERATIONS, ARGON2_MEMORY_KB, VAULT_KEY_BYTES, RECOVERY_PHRASE_WORD_COUNT } from '@/src/constants';

// ─── Constants ────────────────────────────────────────────────────────────────

// Use spec values rather than libsodium presets (they happen to match but we're explicit)
const ARGON2_OPSLIMIT = ARGON2_ITERATIONS;
const ARGON2_MEMLIMIT = ARGON2_MEMORY_KB * 1024; // bytes
// Recovery phrase KDF uses a fixed per-installation salt stored in backup header
export const RECOVERY_KDF_SALT_BYTES = crypto_pwhash_SALTBYTES ?? 16;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EncryptedValue {
  ciphertext: string; // base64
  nonce: string;      // base64 (24 bytes — XChaCha20 nonce)
}

export type WrappedKey = EncryptedValue; // semantic alias

// ─── Initialisation ───────────────────────────────────────────────────────────

let _initialised = false;
export async function initCrypto(): Promise<void> {
  if (_initialised) return;
  await (ready as Promise<void>);
  _initialised = true;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toB64(data: Uint8Array): string {
  return to_base64(data, base64_variants?.ORIGINAL ?? 0);
}

function fromB64(s: string): Uint8Array {
  return from_base64(s, base64_variants?.ORIGINAL ?? 0);
}

function ensureUint8Array(v: Uint8Array | ArrayBuffer): Uint8Array {
  return v instanceof Uint8Array ? v : new Uint8Array(v);
}

// ─── CSPRNG ───────────────────────────────────────────────────────────────────

export function randomBytes(length: number): Uint8Array {
  return ensureUint8Array(randombytes_buf(length, 'uint8array'));
}

// ─── Argon2id KDF ─────────────────────────────────────────────────────────────

export function generateKDFSalt(): Uint8Array {
  return randomBytes(RECOVERY_KDF_SALT_BYTES);
}

export async function deriveMasterKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
  await initCrypto();
  const key = crypto_pwhash(
    VAULT_KEY_BYTES,
    password,
    salt,
    ARGON2_OPSLIMIT,
    ARGON2_MEMLIMIT,
    crypto_pwhash_ALG_ARGON2ID13,
    'uint8array',
  );
  return ensureUint8Array(key);
}

// ─── XChaCha20-Poly1305 encryption ────────────────────────────────────────────

export function encryptData(plaintext: Uint8Array, key: Uint8Array): EncryptedValue {
  const nonce = randomBytes(crypto_aead_xchacha20poly1305_ietf_NPUBBYTES ?? 24);
  const ct = crypto_aead_xchacha20poly1305_ietf_encrypt(
    plaintext,
    null,
    null,
    nonce,
    key,
    'uint8array',
  );
  return { ciphertext: toB64(ensureUint8Array(ct)), nonce: toB64(nonce) };
}

export function decryptData(enc: EncryptedValue, key: Uint8Array): Uint8Array {
  const ct = fromB64(enc.ciphertext);
  const nonce = fromB64(enc.nonce);
  const pt = crypto_aead_xchacha20poly1305_ietf_decrypt(
    null,
    ct,
    null,
    nonce,
    key,
    'uint8array',
  );
  return ensureUint8Array(pt);
}

// ─── Vault Key management ─────────────────────────────────────────────────────

export function generateVaultKey(): Uint8Array {
  return randomBytes(VAULT_KEY_BYTES);
}

export function wrapVaultKey(vaultKey: Uint8Array, wrappingKey: Uint8Array): WrappedKey {
  return encryptData(vaultKey, wrappingKey);
}

export function unwrapVaultKey(wrapped: WrappedKey, wrappingKey: Uint8Array): Uint8Array {
  return decryptData(wrapped, wrappingKey);
}

// ─── Field-level encryption ────────────────────────────────────────────────────

export function encryptField(value: string, vaultKey: Uint8Array): EncryptedValue {
  const bytes = new TextEncoder().encode(value);
  return encryptData(bytes, vaultKey);
}

export function decryptField(enc: EncryptedValue, vaultKey: Uint8Array): string {
  const bytes = decryptData(enc, vaultKey);
  return new TextDecoder().decode(bytes);
}

// ─── Recovery phrase ──────────────────────────────────────────────────────────

export function generateRecoveryPhrase(): string[] {
  const words: string[] = [];
  for (let i = 0; i < RECOVERY_PHRASE_WORD_COUNT; i++) {
    // Use 2 random bytes per word → 0..65535, mod 2048 → slight bias acceptable for UX purposes
    const rand = randomBytes(2);
    const idx = ((rand[0]! << 8) | rand[1]!) % BIP39_WORDLIST.length;
    words.push(BIP39_WORDLIST[idx]!);
  }
  return words;
}

export async function deriveKeyFromPhrase(phrase: string[], salt: Uint8Array): Promise<Uint8Array> {
  const phraseStr = phrase.join(' ');
  return deriveMasterKey(phraseStr, salt);
}

// ─── Base64 helpers (React Native safe, no Node Buffer) ───────────────────────

export function uint8ToBase64(bytes: Uint8Array): string {
  return toB64(bytes);
}

export function base64ToUint8(b64: string): Uint8Array {
  return fromB64(b64);
}

// ─── Integrity ────────────────────────────────────────────────────────────────

export function vaultKeyToHex(vaultKey: Uint8Array): string {
  return Array.from(vaultKey).map((b) => b.toString(16).padStart(2, '0')).join('');
}
