// Clipboard utilities — auto-clear after CLIPBOARD_CLEAR_SECONDS
import * as ExpoClipboard from 'expo-clipboard';
import { CLIPBOARD_CLEAR_SECONDS } from '@/src/constants';

let _clearTimer: ReturnType<typeof setTimeout> | null = null;

export function copyWithAutoClear(value: string): void {
  if (_clearTimer) clearTimeout(_clearTimer);
  ExpoClipboard.setStringAsync(value).catch(() => {});
  _clearTimer = setTimeout(() => {
    ExpoClipboard.setStringAsync('').catch(() => {});
    _clearTimer = null;
  }, CLIPBOARD_CLEAR_SECONDS * 1000);
}

export function cancelAutoClear(): void {
  if (_clearTimer) { clearTimeout(_clearTimer); _clearTimer = null; }
}
