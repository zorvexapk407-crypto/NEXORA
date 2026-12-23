import { db, saveDatabase } from '../database/db.js';

function findOwnedProject(userId, projectKey) {
  const result = db.exec(
    `SELECT id FROM projects WHERE user_id = ? AND project_key = ?`,
    [userId, projectKey]
  );

  return result[0]?.values[0]?.[0] ?? null;
}

export function createStorageBucket(userId, projectKey, options = {}) {
  const projectId = findOwnedProject(userId, projectKey);

  if (!projectId) return null;

  const {
    name,
    isPublic = false,
    maxFileSize = 10485760,
    allowedMimeTypes = []
  } = options ?? {};

  if (
    typeof name !== 'string' ||
    !/^[a-z0-9][a-z0-9_-]{2,62}$/.test(name) ||
    typeof isPublic !== 'boolean' ||
    !Number.isSafeInteger(maxFileSize) ||
    maxFileSize < 1 ||
    !Array.isArray(allowedMimeTypes) ||
    allowedMimeTypes.length > 50 ||
    !allowedMimeTypes.every(
      type => typeof type === 'string' &&
        /^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+*-]*$/i.test(type)
    )
  ) {
    throw new Error('INVALID_STORAGE_BUCKET');
  }

  let transactionStarted = false;
  let recordInserted = false;

  try {
    db.run('BEGIN TRANSACTION');
    transactionStarted = true;

    db.run(
      `INSERT INTO storage_buckets
       (project_id, name, is_public, max_file_size, allowed_mime_types)
       VALUES (?, ?, ?, ?, ?)`,
      [
        projectId,
        name,
        isPublic ? 1 : 0,
        maxFileSize,
        JSON.stringify(allowedMimeTypes)
      ]
    );
    recordInserted = true;

    db.run('COMMIT');
    transactionStarted = false;

    saveDatabase();
    recordInserted = false;

    return getStorageBucket(userId, projectKey, name);
  } catch (error) {
    if (transactionStarted) {
      try {
        db.run('ROLLBACK');
      } catch {}
    }

    if (recordInserted) {
      try {
        db.run(
          'DELETE FROM storage_buckets WHERE project_id = ? AND name = ?',
          [projectId, name]
        );
        saveDatabase();
      } catch {}
    }

    if (error.message?.includes('UNIQUE constraint failed')) {
      throw new Error('STORAGE_BUCKET_ALREADY_EXISTS');
    }

    throw error;
  }
}

export function getStorageBucket(userId, projectKey, name) {
  const projectId = findOwnedProject(userId, projectKey);

  if (!projectId) return null;

  const result = db.exec(
    `SELECT id, name, is_public, max_file_size,
            allowed_mime_types, created_at, updated_at
     FROM storage_buckets
     WHERE project_id = ? AND name = ?`,
    [projectId, name]
  );

  const row = result[0]?.values[0];

  if (!row) return null;

  return {
    id: row[0],
    name: row[1],
    isPublic: Boolean(row[2]),
    maxFileSize: row[3],
    allowedMimeTypes: JSON.parse(row[4]),
    createdAt: row[5],
    updatedAt: row[6]
  };
}

export function listStorageBuckets(userId, projectKey) {
  const projectId = findOwnedProject(userId, projectKey);

  if (!projectId) return null;

  const result = db.exec(
    `SELECT id, name, is_public, max_file_size,
            allowed_mime_types, created_at, updated_at
     FROM storage_buckets
     WHERE project_id = ?
     ORDER BY created_at DESC`,
    [projectId]
  );

  return (result[0]?.values ?? []).map(row => ({
    id: row[0],
    name: row[1],
    isPublic: Boolean(row[2]),
    maxFileSize: row[3],
    allowedMimeTypes: JSON.parse(row[4]),
    createdAt: row[5],
    updatedAt: row[6]
  }));
}

console.log('NEXORA STORAGE BUCKET SERVICE: READY');
