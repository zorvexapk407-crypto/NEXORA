import { db, saveDatabase } from '../database/db.js';

function findCollectionId(projectId, collectionName) {
  const statement = db.prepare(`
    SELECT id
    FROM collections
    WHERE project_id = ? AND name = ?
  `);

  try {
    statement.bind([projectId, collectionName]);
    return statement.step()
      ? statement.getAsObject().id
      : null;
  } finally {
    statement.free();
  }
}

export function createClientDocument(projectId, collectionName, documentKey, data) {
  const collectionId = findCollectionId(projectId, collectionName);
  if (!collectionId) return null;

  const statement = db.prepare(`
    INSERT INTO documents (collection_id, document_key, data)
    VALUES (?, ?, ?)
  `);

  try {
    statement.run([
      collectionId,
      documentKey,
      JSON.stringify(data)
    ]);

    saveDatabase();

    return getClientDocument(
      projectId,
      collectionName,
      documentKey
    );
  } finally {
    statement.free();
  }
}

export function getClientDocument(projectId, collectionName, documentKey) {
  const collectionId = findCollectionId(projectId, collectionName);
  if (!collectionId) return null;

  const statement = db.prepare(`
    SELECT document_key, data, created_at, updated_at
    FROM documents
    WHERE collection_id = ? AND document_key = ?
  `);

  try {
    statement.bind([collectionId, documentKey]);

    if (!statement.step()) return null;

    const document = statement.getAsObject();
    document.data = JSON.parse(document.data);
    return document;
  } finally {
    statement.free();
  }
}

export function getClientDocuments(projectId, collectionName) {
  const collectionId = findCollectionId(projectId, collectionName);
  if (!collectionId) return null;

  const statement = db.prepare(`
    SELECT document_key, data, created_at, updated_at
    FROM documents
    WHERE collection_id = ?
    ORDER BY created_at DESC
  `);

  try {
    statement.bind([collectionId]);

    const documents = [];

    while (statement.step()) {
      const document = statement.getAsObject();
      document.data = JSON.parse(document.data);
      documents.push(document);
    }

    return documents;
  } finally {
    statement.free();
  }
}

export function updateClientDocument(projectId, collectionName, documentKey, data) {
  const collectionId = findCollectionId(projectId, collectionName);
  if (!collectionId) return null;

  const statement = db.prepare(`
    UPDATE documents
    SET data = ?, updated_at = CURRENT_TIMESTAMP
    WHERE collection_id = ? AND document_key = ?
  `);

  try {
    statement.run([
      JSON.stringify(data),
      collectionId,
      documentKey
    ]);

    if (db.getRowsModified() === 0) return null;

    saveDatabase();

    return getClientDocument(
      projectId,
      collectionName,
      documentKey
    );
  } finally {
    statement.free();
  }
}

export function deleteClientDocument(projectId, collectionName, documentKey) {
  const collectionId = findCollectionId(projectId, collectionName);
  if (!collectionId) return false;

  const statement = db.prepare(`
    DELETE FROM documents
    WHERE collection_id = ? AND document_key = ?
  `);

  try {
    statement.run([collectionId, documentKey]);

    if (db.getRowsModified() === 0) return false;

    saveDatabase();
    return true;
  } finally {
    statement.free();
  }
}

console.log('NEXORA CLIENT DOCUMENT SERVICE: READY');
