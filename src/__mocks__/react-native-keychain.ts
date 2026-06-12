// Jest mock for react-native-keychain
const store = new Map<string, string>();

export const BIOMETRY_TYPE = { FACE_ID: 'FaceID', TOUCH_ID: 'TouchID', FINGERPRINT: 'Fingerprint' };
export const ACCESS_CONTROL = { BIOMETRY_ANY: 'BiometryAny', BIOMETRY_CURRENT_SET: 'BiometryCurrentSet', USER_PRESENCE: 'UserPresence' };
export const ACCESSIBLE = { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly' };
export const AUTHENTICATION_TYPE = { BIOMETRICS: 'AuthenticationWithBiometrics' };

export const setGenericPassword = jest.fn(async (_user: string, pass: string, opts?: { service?: string }) => {
  store.set(opts?.service ?? 'default', pass);
  return true;
});
export const getGenericPassword = jest.fn(async (opts?: { service?: string }) => {
  const p = store.get(opts?.service ?? 'default');
  if (!p) return false;
  return { username: 'vault', password: p, service: opts?.service ?? 'default' };
});
export const resetGenericPassword = jest.fn(async (opts?: { service?: string }) => {
  store.delete(opts?.service ?? 'default');
  return true;
});
export const getSupportedBiometryType = jest.fn(async () => BIOMETRY_TYPE.FACE_ID);
export const canImplyAuthentication = jest.fn(async () => true);
