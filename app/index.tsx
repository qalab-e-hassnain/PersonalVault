import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuthStore } from '@/src/stores/authStore';
import { isVaultInitialized } from '@/src/auth/vaultService';
import { isDeviceCompromised } from '@/src/security/rootDetection';
import { colors } from '@/src/constants';

export default function Index() {
  const status = useAuthStore((s) => s.status);
  const setStatus = useAuthStore((s) => s.setStatus);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function boot() {
      // Check device security (warn only — never block)
      const compromised = await isDeviceCompromised();
      if (compromised) {
        // Stored in auth store; lock screen will show the warning
        useAuthStore.setState({ jailbroken: true } as Parameters<typeof useAuthStore.setState>[0]);
      }

      // Determine initial vault status
      const initialized = await isVaultInitialized();
      if (!initialized) {
        setStatus('uninitialized');
      } else if (status === 'uninitialized') {
        setStatus('locked');
      }
      setReady(true);
    }
    boot().catch(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (status === 'uninitialized') return <Redirect href="/welcome" />;
  if (status === 'locked')       return <Redirect href="/lock" />;
  return <Redirect href="/home" />;
}
