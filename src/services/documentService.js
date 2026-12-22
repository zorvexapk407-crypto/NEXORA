import { db, saveDatabase } from '../database/db.js';

function findCollectionId(userId, projectKey, collectionName) {
  const statement = db.prepare(`
    SELECT c.id
    FROM collections c
    JOIN projects p ON p.id = c.project_id
    WHERE p.user_id = ?
      AND p.project_key = ?
      AND c.name = ?
  `);

  try {
    statement.bind([userId, projectKey, collectionName]);
    return statement.step() ? statement.getAsObject().id : null;
  } finally {
    statement.free();
  }
}

export function createDocument(userId, projectKey, collectionName, documentKey, data) {
  const collectionId = findCollectionId(userId, projectKey, collectionName);

  if (!collectionId) return null;

  const statement = db.prepare(`
    INSERT INTO documents (collection_id, document_key, data)
    VALUES (?, ?, ?)
  `);

  try {
    statement.run([collectionId, documentKey, JSON.stringify(data)]);
    saveDatabase();
    return getDocument(userId, projectKey, collectionName, documentKey);
  } finally {
    statement.free();
  }
}

export function getDocument(userId, projectKey, collectionName, documentKey) {
  const statement = db.prepare(`
    SELECT d.document_key, d.data, d.created_at, d.updated_at
    FROM documents d
    JOIN collections c ON c.id = d.collection_id
    JOIN projects p ON p.id = c.project_id
    WHERE p.user_id = ?
      AND p.project_key = ?
      AND c.name = ?
      AND d.document_key = ?
  `);

  try {
    statement.bind([userId, projectKey, collectionName, documentKey]);

    if (!statement.step()) return null;

    const document = statement.getAsObject();
    document.data = JSON.parse(document.data);

    return document;
  } finally {
    statement.free();
  }
}

export function getCollectionDocuments(userId, projectKey, collectionName) {
  const collectionId = findCollectionId(userId, projectKey, collectionName);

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

export function updateDocument(userId, projectKey, collectionName, documentKey, data) {
  const collectionId = findCollectionId(userId, projectKey, collectionName);

  if (!collectionId) return null;

  const statement = db.prepare(`
    UPDATE documents
    SET data = ?, updated_at = CURRENT_TIMESTAMP
    WHERE collection_id = ? AND document_key = ?
  `);

  try {
    statement.run([JSON.stringify(data), collectionId, documentKey]);

    if (db.getRowsModified() === 0) return null;

    saveDatabase();
    return getDocument(userId, projectKey, collectionName, documentKey);
  } finally {
    statement.free();
  }
}

export function deleteDocument(userId, projectKey, collectionName, documentKey) {
  const collectionId = findCollectionId(userId, projectKey, collectionName);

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

console.log('NEXORA DOCUMENT SERVICE: READY');
