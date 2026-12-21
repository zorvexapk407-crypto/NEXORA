import { db, saveDatabase } from './db.js';

export function createUser(email, passwordHash) {
  try {
    const statement = db.prepare(
      'INSERT INTO users (email, password_hash) VALUES (?, ?)'
    );

    try {
      statement.run([email, passwordHash]);
    } finally {
      statement.free();
    }

    saveDatabase();
    return findUserByEmail(email);
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return null;
    }
    throw error;
  }
}

export function findUserByEmail(email) {
  const statement = db.prepare(
    'SELECT id, email, password_hash, created_at FROM users WHERE email = ?'
  );

  try {
    statement.bind([email]);

    if (!statement.step()) {
      return null;
    }

    return statement.getAsObject();
  } finally {
    statement.free();
  }
}
