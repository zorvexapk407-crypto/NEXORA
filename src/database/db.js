import initSqlJs from 'sql.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(currentDir, '../../data');
const dbPath = path.join(dataDir, 'nexora.db');

fs.mkdirSync(dataDir, { recursive: true });

const SQL = await initSqlJs();

export const db = fs.existsSync(dbPath)
  ? new SQL.Database(fs.readFileSync(dbPath))
  : new SQL.Database();

db.run('PRAGMA foreign_keys = ON');

export function saveDatabase() {
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

console.log('NEXORA DATABASE: CONNECTED');
