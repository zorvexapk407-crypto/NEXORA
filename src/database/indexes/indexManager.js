import { db, saveDatabase } from '../db.js';
import { INDEX_DEFINITIONS } from './indexDefinitions.js';

const ALLOWED_TABLES = new Set([
  'projects',
  'documents'
]);

const ALLOWED_COLUMNS = new Set([
  'user_id',
  'collection_id',
  'created_at',
  'updated_at'
]);

export function createDatabaseIndexes() {
  let created = 0;

  for (const index of INDEX_DEFINITIONS) {
    if (!ALLOWED_TABLES.has(index.table)) {
      throw new Error('Invalid index table.');
    }

    if (
      !Array.isArray(index.columns) ||
      index.columns.length === 0 ||
      !index.columns.every(column => ALLOWED_COLUMNS.has(column))
    ) {
      throw new Error('Invalid index columns.');
    }

    const columns = index.columns.join(', ');

    db.run(`
      CREATE INDEX IF NOT EXISTS "${index.name}"
      ON "${index.table}" (${columns})
    `);

    created++;
  }

  saveDatabase();

  console.log(`NEXORA DATABASE INDEXES: ${created} READY`);

  return created;
}
