import { db } from '../database/db.js';

export function listStorageFiles(bucketId, options = {}) {
  const {
    limit = 20,
    offset = 0
  } = options;

  if (
    !Number.isSafeInteger(bucketId) || bucketId < 1 ||
    !Number.isSafeInteger(limit) || limit < 1 || limit > 100 ||
    !Number.isSafeInteger(offset) || offset < 0
  ) {
    throw new Error('INVALID_STORAGE_FILE_QUERY');
  }

  const countStatement = db.prepare(`
    SELECT COUNT(*) AS total
    FROM storage_files
    WHERE bucket_id = ?
  `);

  let total;

  try {
    countStatement.bind([bucketId]);
    countStatement.step();
    total = countStatement.getAsObject().total;
  } finally {
    countStatement.free();
  }

  const queryStatement = db.prepare(`
    SELECT
      id,
      object_key,
      original_name,
      mime_type,
      size_bytes,
      metadata,
      created_at,
      updated_at
    FROM storage_files
    WHERE bucket_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
  `);

  const files = [];

  try {
    queryStatement.bind([bucketId, limit, offset]);

    while (queryStatement.step()) {
      const row = queryStatement.getAsObject();

      files.push({
        id: row.id,
        objectKey: row.object_key,
        originalName: row.original_name,
        mimeType: row.mime_type,
        sizeBytes: row.size_bytes,
        metadata: JSON.parse(row.metadata),
        createdAt: row.created_at,
        updatedAt: row.updated_at
      });
    }
  } finally {
    queryStatement.free();
  }

  return {
    files,
    total,
    limit,
    offset,
    hasMore: offset + files.length < total
  };
}


export function getStorageFile(bucketId, fileId) {
  if (
    !Number.isSafeInteger(bucketId) || bucketId < 1 ||
    !Number.isSafeInteger(fileId) || fileId < 1
  ) {
    throw new Error('INVALID_STORAGE_FILE_QUERY');
  }

  const statement = db.prepare(`
    SELECT
      id,
      object_key,
      original_name,
      mime_type,
      size_bytes,
      metadata,
      created_at,
      updated_at
    FROM storage_files
    WHERE bucket_id = ? AND id = ?
    LIMIT 1
  `);

  try {
    statement.bind([bucketId, fileId]);

    if (!statement.step()) return null;

    const row = statement.getAsObject();

    return {
      id: row.id,
      objectKey: row.object_key,
      originalName: row.original_name,
      mimeType: row.mime_type,
      sizeBytes: row.size_bytes,
      metadata: JSON.parse(row.metadata),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  } finally {
    statement.free();
  }
}


export function getStorageFileForDownload(bucketId, fileId) {
  if (
    !Number.isSafeInteger(bucketId) || bucketId < 1 ||
    !Number.isSafeInteger(fileId) || fileId < 1
  ) {
    throw new Error('INVALID_STORAGE_FILE_QUERY');
  }

  const statement = db.prepare(`
    SELECT
      id,
      original_name,
      mime_type,
      size_bytes,
      storage_path
    FROM storage_files
    WHERE bucket_id = ? AND id = ?
    LIMIT 1
  `);

  try {
    statement.bind([bucketId, fileId]);

    if (!statement.step()) return null;

    const row = statement.getAsObject();

    return {
      id: row.id,
      originalName: row.original_name,
      mimeType: row.mime_type,
      sizeBytes: row.size_bytes,
      storagePath: row.storage_path
    };
  } finally {
    statement.free();
  }
}

console.log('NEXORA STORAGE FILE QUERY SERVICE: READY');
