import sodium from 'libsodium-wrappers';

// libsodium-wrappers needs async init before any crypto call in tests
beforeAll(async () => {
  await sodium.ready;
});
