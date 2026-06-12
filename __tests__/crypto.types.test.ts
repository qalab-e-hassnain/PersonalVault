import { crypto } from '@/src/crypto';
import type { EncryptedValue } from '@/src/crypto';

// Verifies the crypto interface shape compiles correctly.
// Round-trip implementation tests are in Phase 1.
describe('CryptoModule types', () => {
  it('EncryptedValue has ciphertext and nonce', () => {
    const val: EncryptedValue = { ciphertext: 'abc==', nonce: 'xyz==' };
    expect(val.ciphertext).toBe('abc==');
    expect(val.nonce).toBe('xyz==');
  });

  it('placeholder crypto methods throw "Phase 1: not implemented"', async () => {
    expect(() => crypto.generateVaultKey()).toThrow('Phase 1: not implemented');
    await expect(crypto.deriveMasterKey('pass', new Uint8Array(16))).rejects.toThrow(
      'Phase 1: not implemented'
    );
  });
});
