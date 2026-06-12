// CSV import — parses exports from Chrome, Bitwarden, and 1Password.
// All parsing is on-device. No network calls.

import { v4 as uuidv4 } from 'uuid';
import type { VaultItem, ItemField } from '@/src/types';

// ─── Parsers ──────────────────────────────────────────────────────────────────

export type ImportSource = 'chrome' | 'bitwarden' | '1password' | 'generic';

interface CSVRow { [col: string]: string }

function parseCSV(csv: string): CSVRow[] {
  const lines = csv.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 2) return [];
  const headers = splitCSVLine(lines[0] ?? '');
  const rows: CSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i] ?? '';
    if (!line.trim()) continue;
    const vals = splitCSVLine(line);
    const row: CSVRow = {};
    headers.forEach((h, idx) => { row[h] = vals[idx] ?? ''; });
    rows.push(row);
  }
  return rows;
}

function splitCSVLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(cur); cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

function detectSource(headers: string[]): ImportSource {
  const h = headers.map((s) => s.toLowerCase());
  if (h.includes('name') && h.includes('url') && h.includes('username') && h.includes('password') && !h.includes('type'))
    return 'chrome';
  if (h.includes('type') && h.includes('login_uri'))
    return 'bitwarden';
  if (h.includes('type') && h.includes('url') && h.includes('username'))
    return '1password';
  return 'generic';
}

// ─── Source-specific mappings ─────────────────────────────────────────────────

function fromChrome(row: CSVRow): VaultItem {
  const now = Date.now();
  const fields: ItemField[] = [
    { label: 'URL', value: row['url'] ?? '', type: 'url', masked: false },
    { label: 'Username', value: row['username'] ?? '', type: 'text', masked: false },
    { label: 'Password', value: row['password'] ?? '', type: 'password', masked: true },
  ];
  return {
    id: uuidv4(), category: 'password',
    title: row['name'] || row['url'] || 'Imported',
    fields, notes: '', favorite: false,
    createdAt: now, updatedAt: now, deletedAt: null,
  };
}

function fromBitwarden(row: CSVRow): VaultItem | null {
  const now = Date.now();
  const type = row['type']?.toLowerCase();
  if (type === 'note') {
    return {
      id: uuidv4(), category: 'note',
      title: row['name'] || 'Imported note',
      fields: [], notes: row['notes'] ?? '', favorite: row['favorite'] === '1',
      createdAt: now, updatedAt: now, deletedAt: null,
    };
  }
  const fields: ItemField[] = [
    { label: 'URL', value: row['login_uri'] ?? '', type: 'url', masked: false },
    { label: 'Username', value: row['login_username'] ?? '', type: 'text', masked: false },
    { label: 'Password', value: row['login_password'] ?? '', type: 'password', masked: true },
  ];
  if (row['login_totp']) {
    fields.push({ label: 'TOTP Secret', value: row['login_totp'] ?? '', type: 'password', masked: true });
  }
  return {
    id: uuidv4(), category: 'password',
    title: row['name'] || 'Imported',
    fields, notes: row['notes'] ?? '', favorite: row['favorite'] === '1',
    createdAt: now, updatedAt: now, deletedAt: null,
  };
}

function from1Password(row: CSVRow): VaultItem {
  const now = Date.now();
  const fields: ItemField[] = [
    { label: 'URL', value: row['url'] ?? '', type: 'url', masked: false },
    { label: 'Username', value: row['username'] ?? '', type: 'text', masked: false },
    { label: 'Password', value: row['password'] ?? '', type: 'password', masked: true },
  ];
  return {
    id: uuidv4(), category: 'password',
    title: row['title'] || row['name'] || 'Imported',
    fields, notes: row['notes'] ?? '', favorite: false,
    createdAt: now, updatedAt: now, deletedAt: null,
  };
}

function fromGeneric(row: CSVRow): VaultItem {
  const now = Date.now();
  const fields: ItemField[] = Object.entries(row)
    .filter(([k]) => !['name', 'title', 'notes'].includes(k.toLowerCase()))
    .map(([label, value]) => ({
      label,
      value,
      type: label.toLowerCase().includes('password') ? 'password' as const : 'text' as const,
      masked: label.toLowerCase().includes('password'),
    }));
  return {
    id: uuidv4(), category: 'password',
    title: row['name'] || row['title'] || 'Imported',
    fields, notes: row['notes'] ?? '', favorite: false,
    createdAt: now, updatedAt: now, deletedAt: null,
  };
}

// ─── Public API ────────────────────────────────────────────────────────────────

export interface ImportResult {
  items: VaultItem[];
  skipped: number;
  source: ImportSource;
}

export function importFromCSV(csvContent: string): ImportResult {
  const rows = parseCSV(csvContent);
  if (rows.length === 0) return { items: [], skipped: 0, source: 'generic' };

  const source = detectSource(Object.keys(rows[0] ?? {}));
  const items: VaultItem[] = [];
  let skipped = 0;

  for (const row of rows) {
    try {
      let item: VaultItem | null = null;
      if (source === 'chrome') item = fromChrome(row);
      else if (source === 'bitwarden') item = fromBitwarden(row);
      else if (source === '1password') item = from1Password(row);
      else item = fromGeneric(row);
      if (item) items.push(item);
      else skipped++;
    } catch {
      skipped++;
    }
  }

  return { items, skipped, source };
}
