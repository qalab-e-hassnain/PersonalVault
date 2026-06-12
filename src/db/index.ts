// Database module — OP-SQLite with SQLCipher
// The DB is opened with the vault key (as hex) as the SQLCipher PRAGMA key.
// All sensitive field values are additionally encrypted at field level by the crypto module.

import { open } from '@op-engineering/op-sqlite';
import type { VaultItem, Attachment } from '@/src/types';
import { encryptField, decryptField, EncryptedValue } from '@/src/crypto';
import { MIGRATIONS, CURRENT_SCHEMA_VERSION } from './schema';

type DB = ReturnType<typeof open>;
let _db: DB | null = null;
let _vaultKey: Uint8Array | null = null;

// ─── Lifecycle ─────────────────────────────────────────────────────────────────

export async function initDB(vaultKey: Uint8Array): Promise<void> {
  _vaultKey = vaultKey;
  const keyHex = Array.from(vaultKey).map((b) => b.toString(16).padStart(2, '0')).join('');
  _db = open({ name: 'vault.db', encryptionKey: keyHex });
  await runMigrations(_db);
}

export async function closeDB(): Promise<void> {
  if (_db) {
    await (_db as unknown as { close?: () => Promise<void> }).close?.();
    _db = null;
  }
  _vaultKey = null;
}

function requireDB(): DB {
  if (!_db) throw new Error('DB not initialised — call initDB first');
  return _db;
}

function requireKey(): Uint8Array {
  if (!_vaultKey) throw new Error('Vault key not set');
  return _vaultKey;
}

// ─── Migrations ────────────────────────────────────────────────────────────────

async function runMigrations(db: DB): Promise<void> {
  await db.execute(`CREATE TABLE IF NOT EXISTS _migrations (version INTEGER PRIMARY KEY)`);
  const { rows } = await db.execute(`SELECT MAX(version) as v FROM _migrations`);
  const current = (rows[0]?.['v'] as number | null) ?? 0;

  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    // Split on semicolons so each statement runs separately
    const statements = m.sql.split(';').map((s) => s.trim()).filter(Boolean);
    for (const stmt of statements) {
      await db.execute(stmt);
    }
    await db.execute(`INSERT OR REPLACE INTO _migrations (version) VALUES (?)`, [m.version]);
  }
}

// ─── Meta ──────────────────────────────────────────────────────────────────────

export async function getMeta(key: string): Promise<string | null> {
  const db = requireDB();
  const { rows } = await db.execute(`SELECT value FROM meta WHERE key = ?`, [key]);
  return (rows[0]?.['value'] as string) ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = requireDB();
  await db.execute(
    `INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}

// ─── Serialisation helpers ────────────────────────────────────────────────────

interface StoredField {
  label: string;
  value_enc: EncryptedValue;
  type: string;
  masked: boolean;
}

function encryptFields(fields: VaultItem['fields'], vk: Uint8Array): string {
  const stored: StoredField[] = fields.map((f) => ({
    label: f.label,
    value_enc: encryptField(f.value, vk),
    type: f.type,
    masked: f.masked,
  }));
  return JSON.stringify(stored);
}

function decryptFields(json: string, vk: Uint8Array): VaultItem['fields'] {
  const stored: StoredField[] = JSON.parse(json);
  return stored.map((f) => ({
    label: f.label,
    value: decryptField(f.value_enc, vk),
    type: f.type as VaultItem['fields'][0]['type'],
    masked: f.masked,
  }));
}

// ─── Items ─────────────────────────────────────────────────────────────────────

function rowToItem(row: Record<string, unknown>, vk: Uint8Array): VaultItem {
  const notesEnc = row['notes_enc'] as string;
  const notesNonce = row['notes_nonce'] as string;
  const notes = notesEnc
    ? decryptField({ ciphertext: notesEnc, nonce: notesNonce }, vk)
    : '';
  return {
    id: row['id'] as string,
    category: row['category'] as VaultItem['category'],
    title: row['title'] as string,
    fields: decryptFields(row['fields_json'] as string, vk),
    notes,
    favorite: Boolean(row['favorite']),
    createdAt: row['created_at'] as number,
    updatedAt: row['updated_at'] as number,
    deletedAt: (row['deleted_at'] as number | null) ?? null,
  };
}

export async function getAllItems(): Promise<VaultItem[]> {
  const db = requireDB();
  const vk = requireKey();
  const { rows } = await db.execute(`SELECT * FROM items WHERE deleted_at IS NULL ORDER BY favorite DESC, updated_at DESC`);
  return rows.map((r) => rowToItem(r, vk));
}

export async function getItem(id: string): Promise<VaultItem | null> {
  const db = requireDB();
  const vk = requireKey();
  const { rows } = await db.execute(`SELECT * FROM items WHERE id = ?`, [id]);
  if (!rows[0]) return null;
  return rowToItem(rows[0], vk);
}

export async function getDeletedItems(): Promise<VaultItem[]> {
  const db = requireDB();
  const vk = requireKey();
  const { rows } = await db.execute(`SELECT * FROM items WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC`);
  return rows.map((r) => rowToItem(r, vk));
}

export async function upsertItem(item: VaultItem): Promise<void> {
  const db = requireDB();
  const vk = requireKey();
  const fieldsJson = encryptFields(item.fields, vk);
  const notesEnc = item.notes ? encryptField(item.notes, vk) : { ciphertext: '', nonce: '' };
  await db.execute(
    `INSERT INTO items (id, category, title, fields_json, notes_enc, notes_nonce, favorite, sort_order, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       category=excluded.category, title=excluded.title, fields_json=excluded.fields_json,
       notes_enc=excluded.notes_enc, notes_nonce=excluded.notes_nonce, favorite=excluded.favorite,
       updated_at=excluded.updated_at, deleted_at=excluded.deleted_at`,
    [item.id, item.category, item.title, fieldsJson, notesEnc.ciphertext, notesEnc.nonce,
     item.favorite ? 1 : 0, item.createdAt, item.updatedAt, item.deletedAt ?? null],
  );
}

export async function softDeleteItem(id: string): Promise<void> {
  const db = requireDB();
  await db.execute(`UPDATE items SET deleted_at = ? WHERE id = ?`, [Date.now(), id]);
}

export async function restoreItem(id: string): Promise<void> {
  const db = requireDB();
  await db.execute(`UPDATE items SET deleted_at = NULL WHERE id = ?`, [id]);
}

export async function permanentlyDeleteItem(id: string): Promise<void> {
  const db = requireDB();
  await db.execute(`DELETE FROM items WHERE id = ?`, [id]);
}

export async function emptyTrash(olderThanMs?: number): Promise<void> {
  const db = requireDB();
  if (olderThanMs) {
    const cutoff = Date.now() - olderThanMs;
    await db.execute(`DELETE FROM items WHERE deleted_at IS NOT NULL AND deleted_at < ?`, [cutoff]);
  } else {
    await db.execute(`DELETE FROM items WHERE deleted_at IS NOT NULL`);
  }
}

// ─── Attachments ───────────────────────────────────────────────────────────────

export async function getAttachments(itemId: string): Promise<Attachment[]> {
  const db = requireDB();
  const { rows } = await db.execute(`SELECT * FROM attachments WHERE item_id = ?`, [itemId]);
  return rows.map((r) => ({
    id: r['id'] as string,
    itemId: r['item_id'] as string,
    filename: r['filename'] as string,
    mime: r['mime'] as string,
    blobPath: r['blob_path'] as string,
    size: r['size'] as number,
    createdAt: r['created_at'] as number,
  }));
}

export async function addAttachment(a: Attachment): Promise<void> {
  const db = requireDB();
  await db.execute(
    `INSERT INTO attachments (id, item_id, filename, mime, blob_path, size, created_at) VALUES (?,?,?,?,?,?,?)`,
    [a.id, a.itemId, a.filename, a.mime, a.blobPath, a.size, a.createdAt],
  );
}

export async function removeAttachment(id: string): Promise<void> {
  const db = requireDB();
  await db.execute(`DELETE FROM attachments WHERE id = ?`, [id]);
}
