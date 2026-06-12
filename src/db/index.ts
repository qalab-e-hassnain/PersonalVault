// Database module — Phase 1 implementation
// OP-SQLite with SQLCipher (whole-database encryption at rest)

import type { VaultItem, Attachment } from '@/src/types';

export interface DbModule {
  /** Open + initialize the encrypted DB with the vault key */
  init(vaultKey: Uint8Array): Promise<void>;
  /** Close DB and wipe the in-memory key (called on lock) */
  close(): Promise<void>;
  // ── Items ──────────────────────────────────────────────────────────────
  getAllItems(): Promise<VaultItem[]>;
  getItem(id: string): Promise<VaultItem | null>;
  upsertItem(item: VaultItem): Promise<void>;
  softDeleteItem(id: string): Promise<void>;
  restoreItem(id: string): Promise<void>;
  /** Permanently delete items in trash older than TRASH_RETENTION_DAYS */
  emptyTrash(): Promise<void>;
  // ── Attachments ────────────────────────────────────────────────────────
  getAttachments(itemId: string): Promise<Attachment[]>;
  addAttachment(attachment: Attachment): Promise<void>;
  removeAttachment(id: string): Promise<void>;
  // ── Meta ───────────────────────────────────────────────────────────────
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
}

export const db: DbModule = {
  init: () => Promise.reject(new Error('Phase 1: not implemented')),
  close: () => Promise.reject(new Error('Phase 1: not implemented')),
  getAllItems: () => Promise.reject(new Error('Phase 1: not implemented')),
  getItem: () => Promise.reject(new Error('Phase 1: not implemented')),
  upsertItem: () => Promise.reject(new Error('Phase 1: not implemented')),
  softDeleteItem: () => Promise.reject(new Error('Phase 1: not implemented')),
  restoreItem: () => Promise.reject(new Error('Phase 1: not implemented')),
  emptyTrash: () => Promise.reject(new Error('Phase 1: not implemented')),
  getAttachments: () => Promise.reject(new Error('Phase 1: not implemented')),
  addAttachment: () => Promise.reject(new Error('Phase 1: not implemented')),
  removeAttachment: () => Promise.reject(new Error('Phase 1: not implemented')),
  getMeta: () => Promise.reject(new Error('Phase 1: not implemented')),
  setMeta: () => Promise.reject(new Error('Phase 1: not implemented')),
};
