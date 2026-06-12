// Jest mock: routes react-native-libsodium → pure-JS libsodium-wrappers-sumo.
// sumo build required for crypto_pwhash (Argon2id) — not in the standard wrappers build.
// Uses wrapper functions (not re-exports) so calls hit sodium AFTER sodium.ready resolves.
import sodium from 'libsodium-wrappers-sumo';

export default sodium;
export const ready = sodium.ready;

// Pull constants from the real library synchronously — they're available before ready.
// base64_variants in sumo: ORIGINAL=1, ORIGINAL_NO_PADDING=3, URLSAFE=5, URLSAFE_NO_PADDING=7
// (non-sumo build uses 0/1/2/3 — always use the real export, never hardcode).
const _s = sodium as unknown as Record<string, unknown>;
export const base64_variants = _s['base64_variants'] as Record<string, number>;
export const crypto_pwhash_SALTBYTES = 16;
export const crypto_pwhash_ALG_ARGON2ID13 = 2;
export const crypto_pwhash_OPSLIMIT_INTERACTIVE = 2;
export const crypto_pwhash_MEMLIMIT_INTERACTIVE = 67108864;
export const crypto_aead_xchacha20poly1305_ietf_KEYBYTES = 32;
export const crypto_aead_xchacha20poly1305_ietf_NPUBBYTES = 24;

// Function wrappers — delegate at call time (post-ready) to avoid captured-undefined problem
type Fn = (...a: unknown[]) => unknown;
const s = sodium as unknown as Record<string, Fn>;
export const randombytes_buf: Fn = (...a) => s['randombytes_buf']!(...a);
export const crypto_pwhash: Fn = (...a) => s['crypto_pwhash']!(...a);
export const crypto_aead_xchacha20poly1305_ietf_encrypt: Fn = (...a) => s['crypto_aead_xchacha20poly1305_ietf_encrypt']!(...a);
export const crypto_aead_xchacha20poly1305_ietf_decrypt: Fn = (...a) => s['crypto_aead_xchacha20poly1305_ietf_decrypt']!(...a);
export const from_base64: Fn = (...a) => s['from_base64']!(...a);
export const to_base64: Fn = (...a) => s['to_base64']!(...a);
