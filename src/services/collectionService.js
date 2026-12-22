import { db, saveDatabase } from '../database/db.js';

function findProjectId(userId, projectKey) {
  const statement = db.prepare(`
    SELECT id FROM projects
    WHERE user_id = ? AND project_key = ?
  `);

  try {
    statement.bind([userId, projectKey]);
    return statement.step() ? statement.getAsObject().id : null;
  } finally {
    statement.free();
  }
}

export function createCollection(userId, projectKey, name) {
  const projectId = findProjectId(userId, projectKey);

  if (!projectId) return null;

  const statement = db.prepare(`
    INSERT INTO collections (project_id, name)
    VALUES (?, ?)
  `);

  try {
    statement.run([projectId, name]);
    saveDatabase();
    return findCollection(userId, projectKey, name);
  } catch (error) {
    if (error.message.includes('UNIQUE')) return null;
    throw error;
  } finally {
    statement.free();
  }
}

export function findCollection(userId, projectKey, name) {
  const statement = db.prepare(`
    SELECT c.id, c.name, c.created_at
    FROM collections c
    JOIN projects p ON p.id = c.project_id
    WHERE p.user_id = ?
      AND p.project_key = ?
      AND c.name = ?
  `);

  try {
    statement.bind([userId, projectKey, name]);
    return statement.step() ? statement.getAsObject() : null;
  } finally {
    statement.free();
  }
}

export function getProjectCollections(userId, projectKey) {
  const statement = db.prepare(`
    SELECT c.id, c.name, c.created_at
    FROM collections c
    JOIN projects p ON p.id = c.project_id
    WHERE p.user_id = ?
      AND p.project_key = ?
    ORDER BY c.created_at DESC
  `);

  try {
    statement.bind([userId, projectKey]);

    const collections = [];

    while (statement.step()) {
      collections.push(statement.getAsObject());
    }

    return collections;
  } finally {
    statement.free();
  }
}

console.log('NEXORA COLLECTION SERVICE: READY');
