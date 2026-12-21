import { randomBytes } from 'node:crypto';
import { db, saveDatabase } from '../database/db.js';

export function createProject(userId, name) {
  const projectKey = randomBytes(24).toString('hex');

  const statement = db.prepare(`
    INSERT INTO projects (user_id, name, project_key)
    VALUES (?, ?, ?)
  `);

  try {
    statement.run([userId, name, projectKey]);
  } finally {
    statement.free();
  }

  saveDatabase();

  return findProjectByKey(userId, projectKey);
}

export function findProjectByKey(userId, projectKey) {
  const statement = db.prepare(`
    SELECT id, name, project_key, created_at, updated_at
    FROM projects
    WHERE user_id = ? AND project_key = ?
  `);

  try {
    statement.bind([userId, projectKey]);
    return statement.step() ? statement.getAsObject() : null;
  } finally {
    statement.free();
  }
}

console.log('NEXORA PROJECT SERVICE: READY');

export function getUserProjects(userId) {
  const statement = db.prepare(`
    SELECT id, name, project_key, created_at, updated_at
    FROM projects
    WHERE user_id = ?
    ORDER BY created_at DESC
  `);

  try {
    statement.bind([userId]);
    const projects = [];

    while (statement.step()) {
      projects.push(statement.getAsObject());
    }

    return projects;
  } finally {
    statement.free();
  }
}

export function updateProject(userId, projectKey, newName) {
  const statement = db.prepare(`
    UPDATE projects
    SET name = ?, updated_at = CURRENT_TIMESTAMP
    WHERE user_id = ? AND project_key = ?
  `);

  try {
    statement.run([newName, userId, projectKey]);
    saveDatabase();
    return findProjectByKey(userId, projectKey);
  } finally {
    statement.free();
  }
}

export function deleteProject(userId, projectKey) {
  const statement = db.prepare(`
    DELETE FROM projects
    WHERE user_id = ? AND project_key = ?
  `);

  try {
    statement.run([userId, projectKey]);

    const deleted = db.getRowsModified() > 0;

    if (deleted) {
      saveDatabase();
    }

    return deleted;
  } finally {
    statement.free();
  }
}
