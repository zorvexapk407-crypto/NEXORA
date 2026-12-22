import { db, saveDatabase } from '../db.js';

db.run(`
  CREATE TABLE IF NOT EXISTS storage_buckets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    is_public INTEGER NOT NULL DEFAULT 0,
    max_file_size INTEGER NOT NULL DEFAULT 10485760,
    allowed_mime_types TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(project_id, name),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS storage_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bucket_id INTEGER NOT NULL,
    object_key TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    storage_path TEXT NOT NULL,
    metadata TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(bucket_id, object_key),
    FOREIGN KEY (bucket_id) REFERENCES storage_buckets(id) ON DELETE CASCADE
  )
`);

db.run(`
  CREATE INDEX IF NOT EXISTS idx_storage_buckets_project_id
  ON storage_buckets(project_id)
`);

db.run(`
  CREATE INDEX IF NOT EXISTS idx_storage_files_bucket_id
  ON storage_files(bucket_id)
`);

saveDatabase();

console.log('NEXORA STORAGE BUCKETS TABLE: READY');
console.log('NEXORA STORAGE FILES TABLE: READY');
console.log('NEXORA STORAGE INDEXES: READY');
