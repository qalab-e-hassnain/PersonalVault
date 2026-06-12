import { Redirect } from 'expo-router';
import { useAuthStore } from '@/src/stores/authStore';

export default function Index() {
  const status = useAuthStore((s) => s.status);

  if (status === 'uninitialized') return <Redirect href="/welcome" />;
  if (status === 'locked') return <Redirect href="/lock" />;
  return <Redirect href="/home" />;
}
