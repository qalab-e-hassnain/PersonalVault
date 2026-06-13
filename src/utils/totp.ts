// TOTP (RFC 6238) — SHA-1 HMAC, 30s period, 6-digit code
// Uses Web Crypto API (crypto.subtle) — available in React Native

function toArrayBuffer(arr: Uint8Array): ArrayBuffer {
  return arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength) as ArrayBuffer;
}

function base32Decode(encoded: string): Uint8Array {
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = encoded.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const bits = Array.from(clean)
    .map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, '0'))
    .join('');
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

async function hmacSha1(key: Uint8Array, data: Uint8Array): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(key),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  return crypto.subtle.sign('HMAC', cryptoKey, toArrayBuffer(data));
}

export async function generateTOTP(secret: string, time = Date.now()): Promise<string> {
  const key = base32Decode(secret);
  const counter = Math.floor(time / 1000 / 30);

  const counterBytes = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) {
    counterBytes[i] = c & 0xff;
    c = Math.floor(c / 256);
  }

  const hmac = await hmacSha1(key, counterBytes);
  const view = new DataView(hmac);
  const offset = view.getUint8(19) & 0x0f;
  const code = (view.getUint32(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, '0');
}

export function totpSecondsRemaining(time = Date.now()): number {
  return 30 - (Math.floor(time / 1000) % 30);
}
