// Password generator — pure JS, CSPRNG via crypto.getRandomValues (available in RN)
// No native module needed.

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export const DEFAULT_OPTIONS: PasswordOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
};

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?';

function randomIndexes(count: number, max: number): number[] {
  const buf = new Uint32Array(count);
  crypto.getRandomValues(buf);
  return Array.from(buf).map((v) => v % max);
}

export function generatePassword(opts: PasswordOptions = DEFAULT_OPTIONS): string {
  let charset = '';
  const required: string[] = [];

  if (opts.lowercase) { charset += LOWER; required.push(LOWER[randomIndexes(1, LOWER.length)[0]!]!); }
  if (opts.uppercase) { charset += UPPER; required.push(UPPER[randomIndexes(1, UPPER.length)[0]!]!); }
  if (opts.numbers)   { charset += DIGITS; required.push(DIGITS[randomIndexes(1, DIGITS.length)[0]!]!); }
  if (opts.symbols)   { charset += SYMBOLS; required.push(SYMBOLS[randomIndexes(1, SYMBOLS.length)[0]!]!); }

  if (!charset) return '';

  const randomPart = randomIndexes(Math.max(opts.length - required.length, 0), charset.length)
    .map((i) => charset[i]!);

  // Shuffle required + random
  const all = [...required, ...randomPart];
  const shuffleIndexes = randomIndexes(all.length, all.length * 100);
  all.sort((_, __, i = 0) => shuffleIndexes[i++]! - shuffleIndexes[i]!);

  // Fisher-Yates shuffle with CSPRNG
  const shuffleBuf = randomIndexes(all.length, all.length);
  for (let i = all.length - 1; i > 0; i--) {
    const j = shuffleBuf[i]! % (i + 1);
    [all[i], all[j]] = [all[j]!, all[i]!];
  }

  return all.join('');
}

// Passphrase generator (word-based)
const PASSPHRASE_WORDS = [
  'apple','bridge','canyon','dragon','eagle','forest','glacier','harbor','island','jungle',
  'knight','lemon','marble','noble','ocean','palace','quest','river','summit','tower',
  'ultra','valley','winter','xenon','yellow','zenith','amber','beacon','cedar','delta',
  'ember','falcon','grove','haven','ivory','jasper','kindle','lotus','maple','nectar',
];

export function generatePassphrase(wordCount = 4, separator = '-'): string {
  const buf = new Uint32Array(wordCount);
  crypto.getRandomValues(buf);
  return Array.from(buf).map((v) => PASSPHRASE_WORDS[v % PASSPHRASE_WORDS.length]!).join(separator);
}
