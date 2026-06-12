import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ScreenCapture from 'expo-screen-capture';
import { startAutoLock, stopAutoLock } from '@/src/security/autoLock';
import { useAuthStore } from '@/src/stores/authStore';

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);

  // Screenshot blocking
  useEffect(() => {
    ScreenCapture.preventScreenCaptureAsync().catch(() => {});
    const sub = ScreenCapture.addScreenshotListener(() => {
      // iOS can't fully block screenshots; inform the user
      // A toast/alert would go here (Phase 5 polish)
    });
    return () => {
      sub.remove();
      ScreenCapture.allowScreenCaptureAsync().catch(() => {});
    };
  }, []);

  // Auto-lock — start when unlocked, stop when locked
  useEffect(() => {
    if (status === 'unlocked') {
      startAutoLock();
    } else {
      stopAutoLock();
    }
    return () => stopAutoLock();
  }, [status]);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
