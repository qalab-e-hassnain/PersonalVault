// Root/jailbreak detection — warns the user, does NOT block the app.
// Checks common indicators; not bulletproof by design (no defense-in-depth theatre).
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

const JAILBREAK_PATHS = [
  '/Applications/Cydia.app',
  '/Library/MobileSubstrate/MobileSubstrate.dylib',
  '/bin/bash',
  '/usr/sbin/sshd',
  '/etc/apt',
  '/private/var/lib/apt/',
];

const ROOT_PATHS = [
  '/system/app/Superuser.apk',
  '/system/xbin/su',
  '/system/bin/su',
  '/data/local/xbin/su',
  '/data/local/bin/su',
  '/data/local/su',
];

export async function isDeviceCompromised(): Promise<boolean> {
  try {
    const paths = Platform.OS === 'ios' ? JAILBREAK_PATHS : ROOT_PATHS;
    for (const p of paths) {
      const info = await FileSystem.getInfoAsync(p);
      if (info.exists) return true;
    }
    return false;
  } catch {
    return false;
  }
}
