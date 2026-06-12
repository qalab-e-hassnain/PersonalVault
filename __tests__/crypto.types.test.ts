import type { EncryptedValue } from '@/src/crypto';

describe('EncryptedValue type', () => {
  it('has ciphertext and nonce fields', () => {
    const val: EncryptedValue = { ciphertext: 'abc==', nonce: 'xyz==' };
    expect(val.ciphertext).toBe('abc==');
    expect(val.nonce).toBe('xyz==');
  });
});
