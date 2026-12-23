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
  const tempPath = `${dbPath}.${process.pid}.tmp`;

  try {
    fs.writeFileSync(tempPath, Buffer.from(data), {
      mode: 0o600
    });

    fs.renameSync(tempPath, dbPath);
  } catch (error) {
    try {
      fs.unlinkSync(tempPath);
    } catch {}

    throw error;
  }
}

console.log('NEXORA DATABASE: CONNECTED');
