import { create } from 'zustand';
import type { VaultItem } from '@/src/types';

interface VaultState {
  items: VaultItem[];
  isLoading: boolean;
  setItems: (items: VaultItem[]) => void;
  upsertItem: (item: VaultItem) => void;
  removeItem: (id: string) => void;
  setLoading: (loading: boolean) => void;
  clear: () => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  items: [],
  isLoading: false,
  setItems: (items) => set({ items }),
  upsertItem: (item) =>
    set((s) => {
      const idx = s.items.findIndex((i) => i.id === item.id);
      if (idx >= 0) {
        const next = [...s.items];
        next[idx] = item;
        return { items: next };
      }
      return { items: [item, ...s.items] };
    }),
  removeItem: (id) =>
    set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
  setLoading: (isLoading) => set({ isLoading }),
  clear: () => set({ items: [], isLoading: false }),
}));
