import { useEffect } from 'react';
import { Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ScreenCapture from 'expo-screen-capture';
import * as Notifications from 'expo-notifications';
import { startAutoLock, stopAutoLock } from '@/src/security/autoLock';
import { useAuthStore } from '@/src/stores/authStore';

export default function RootLayout() {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);

  // Screenshot blocking
  useEffect(() => {
    ScreenCapture.preventScreenCaptureAsync().catch(() => {});
    const sub = ScreenCapture.addScreenshotListener(() => {
      Alert.alert(
        'Screenshot detected',
        'Screenshots may expose sensitive vault data. Consider deleting it from your Photos.',
        [{ text: 'OK' }],
      );
    });
    return () => {
      sub.remove();
      ScreenCapture.allowScreenCaptureAsync().catch(() => {});
    };
  }, []);

  // Deep link from notification tap → item detail
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const itemId = response.notification.request.content.data?.itemId as string | undefined;
      if (itemId && status === 'unlocked') {
        router.push(`/item/${itemId}` as never);
      }
    });
    return () => sub.remove();
  }, [status]);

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
