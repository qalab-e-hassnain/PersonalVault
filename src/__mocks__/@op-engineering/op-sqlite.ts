// Jest mock for @op-engineering/op-sqlite
// Uses a simple in-memory Map so DB tests run without native SQLCipher build.
type Row = Record<string, unknown>;
type Scalar = string | number | boolean | null | ArrayBuffer | ArrayBufferView;

const stores = new Map<string, Map<string, Row[]>>();

function getTable(dbName: string, table: string): Row[] {
  if (!stores.has(dbName)) stores.set(dbName, new Map());
  const db = stores.get(dbName)!;
  if (!db.has(table)) db.set(table, []);
  return db.get(table)!;
}

class MockDB {
  private name: string;
  constructor(name: string) {
    this.name = name;
  }

  async execute(sql: string, params: Scalar[] = []) {
    // Minimal SQL parsing for INSERT, SELECT, UPDATE, DELETE
    const s = sql.trim().toUpperCase();
    if (s.startsWith('CREATE') || s.startsWith('PRAGMA') || s.startsWith('DROP')) {
      return { rows: [], rowsAffected: 0 };
    }

    const tableMatch = sql.match(/(?:INTO|FROM|UPDATE)\s+"?(\w+)"?/i);
    const tableName = tableMatch?.[1] ?? 'unknown';

    if (s.startsWith('INSERT')) {
      const colMatch = sql.match(/\(([^)]+)\)\s+VALUES/i);
      const cols = colMatch?.[1].split(',').map((c) => c.trim().replace(/"/g, '')) ?? [];
      const row: Row = {};
      cols.forEach((col, i) => { row[col] = params[i] as unknown; });
      getTable(this.name, tableName).push(row);
      return { rows: [], rowsAffected: 1, insertId: getTable(this.name, tableName).length };
    }

    if (s.startsWith('SELECT')) {
      const rows = [...getTable(this.name, tableName)];
      const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/i);
      if (whereMatch && params.length > 0) {
        const col = whereMatch[1] as string;
        const val = params[0];
        return { rows: rows.filter((r) => r[col] === val), rowsAffected: 0 };
      }
      return { rows, rowsAffected: 0 };
    }

    if (s.startsWith('UPDATE')) {
      const table = getTable(this.name, tableName);
      const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/i);
      let affected = 0;
      if (whereMatch) {
        const col = whereMatch[1] as string;
        const idVal = params[params.length - 1];
        table.forEach((r) => {
          if (r[col] === idVal) {
            const setMatch = sql.match(/SET\s+(.+?)\s+WHERE/i);
            const pairs = setMatch?.[1].split(',') ?? [];
            pairs.forEach((pair, i) => {
              const key = pair.split('=')[0]?.trim().replace(/"/g, '') ?? '';
              r[key] = params[i] as unknown;
            });
            affected++;
          }
        });
      }
      return { rows: [], rowsAffected: affected };
    }

    if (s.startsWith('DELETE')) {
      const table = getTable(this.name, tableName);
      const whereMatch = sql.match(/WHERE\s+(\w+)\s*=\s*\?/i);
      let affected = 0;
      if (whereMatch) {
        const col = whereMatch[1] as string;
        const val = params[0];
        const before = table.length;
        const next = table.filter((r) => r[col] !== val);
        table.length = 0;
        next.forEach((r) => table.push(r));
        affected = before - table.length;
      }
      return { rows: [], rowsAffected: affected };
    }

    return { rows: [], rowsAffected: 0 };
  }

  async executeBatch(commands: [string, Scalar[]][]) {
    for (const [sql, params] of commands) {
      await this.execute(sql, params);
    }
    return { rowsAffected: commands.length };
  }

  async transaction(fn: (tx: MockDB) => Promise<void>) {
    await fn(this);
    return { rowsAffected: 0 };
  }

  async close() {
    stores.delete(this.name);
  }
}

export const open = (params: { name: string; encryptionKey?: string }) => {
  return new MockDB(params.name);
};
