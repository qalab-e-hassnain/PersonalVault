// DB schema + migration system
// Migrations are append-only: never edit an existing entry, only add new ones.

export interface Migration {
  version: number;
  sql: string;
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS meta (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS items (
        id          TEXT PRIMARY KEY,
        category    TEXT NOT NULL,
        title       TEXT NOT NULL,
        fields_json TEXT NOT NULL DEFAULT '[]',
        notes_enc   TEXT NOT NULL DEFAULT '',
        notes_nonce TEXT NOT NULL DEFAULT '',
        favorite    INTEGER NOT NULL DEFAULT 0,
        sort_order  INTEGER NOT NULL DEFAULT 0,
        created_at  INTEGER NOT NULL,
        updated_at  INTEGER NOT NULL,
        deleted_at  INTEGER
      );

      CREATE INDEX IF NOT EXISTS items_category ON items(category);
      CREATE INDEX IF NOT EXISTS items_favorite ON items(favorite);
      CREATE INDEX IF NOT EXISTS items_deleted  ON items(deleted_at);

      CREATE TABLE IF NOT EXISTS attachments (
        id          TEXT PRIMARY KEY,
        item_id     TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
        filename    TEXT NOT NULL,
        mime        TEXT NOT NULL,
        blob_path   TEXT NOT NULL,
        size        INTEGER NOT NULL DEFAULT 0,
        created_at  INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS attachments_item ON attachments(item_id);
    `,
  },
  // v2: add tags (Phase 1 gap — tags table)
  {
    version: 2,
    sql: `
      CREATE TABLE IF NOT EXISTS tags (
        id    TEXT PRIMARY KEY,
        name  TEXT NOT NULL UNIQUE
      );
      CREATE TABLE IF NOT EXISTS item_tags (
        item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
        tag_id  TEXT NOT NULL REFERENCES tags(id)  ON DELETE CASCADE,
        PRIMARY KEY (item_id, tag_id)
      );
    `,
  },
];

export const CURRENT_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1]!.version;
