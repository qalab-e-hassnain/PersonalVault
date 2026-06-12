import { useAuthStore } from '@/src/stores/authStore';
import { useVaultStore } from '@/src/stores/vaultStore';

describe('authStore', () => {
  beforeEach(() => useAuthStore.setState({ status: 'uninitialized', vaultKey: null, failedAttempts: 0 }));

  it('starts uninitialized', () => {
    expect(useAuthStore.getState().status).toBe('uninitialized');
  });

  it('lock clears vaultKey', () => {
    useAuthStore.setState({ status: 'unlocked', vaultKey: new Uint8Array(32) });
    useAuthStore.getState().lock();
    const { status, vaultKey } = useAuthStore.getState();
    expect(status).toBe('locked');
    expect(vaultKey).toBeNull();
  });

  it('tracks failed attempts', () => {
    useAuthStore.getState().incrementFailedAttempts();
    useAuthStore.getState().incrementFailedAttempts();
    expect(useAuthStore.getState().failedAttempts).toBe(2);
    useAuthStore.getState().resetFailedAttempts();
    expect(useAuthStore.getState().failedAttempts).toBe(0);
  });
});

describe('vaultStore', () => {
  beforeEach(() => useVaultStore.setState({ items: [], isLoading: false }));

  it('upserts new item', () => {
    const item = {
      id: 'test-1',
      category: 'password' as const,
      title: 'Test',
      fields: [],
      notes: '',
      favorite: false,
      createdAt: 0,
      updatedAt: 0,
      deletedAt: null,
    };
    useVaultStore.getState().upsertItem(item);
    expect(useVaultStore.getState().items).toHaveLength(1);
    expect(useVaultStore.getState().items[0]?.title).toBe('Test');
  });

  it('updates existing item', () => {
    const base = { id: 'x', category: 'note' as const, title: 'Old', fields: [], notes: '', favorite: false, createdAt: 0, updatedAt: 0, deletedAt: null };
    useVaultStore.setState({ items: [base] });
    useVaultStore.getState().upsertItem({ ...base, title: 'New' });
    expect(useVaultStore.getState().items).toHaveLength(1);
    expect(useVaultStore.getState().items[0]?.title).toBe('New');
  });
});
