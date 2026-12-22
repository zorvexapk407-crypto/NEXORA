import {
  createDocument,
  getDocument,
  getCollectionDocuments,
  updateDocument,
  deleteDocument
} from '../services/documentService.js';

function validDocumentData(data) {
  return data !== null &&
    typeof data === 'object' &&
    !Array.isArray(data);
}

function getParams(req) {
  return {
    userId: Number(req.user.sub),
    projectKey: req.params.projectKey,
    collectionName: req.params.collectionName,
    documentKey: req.params.documentKey
  };
}

export function postDocument(req, res, next) {
  try {
    const { userId, projectKey, collectionName } = getParams(req);
    const documentKey = req.body?.documentKey;
    const data = req.body?.data;

    if (typeof documentKey !== 'string' ||
        !documentKey.trim() ||
        documentKey.trim().length > 128) {
      return res.status(400).json({
        success: false,
        error: 'Document key must be between 1 and 128 characters.'
      });
    }

    if (!validDocumentData(data)) {
      return res.status(400).json({
        success: false,
        error: 'Document data must be a JSON object.'
      });
    }

    const document = createDocument(
      userId, projectKey, collectionName, documentKey.trim(), data
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Project or collection not found.'
      });
    }

    return res.status(201).json({ success: true, document });
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(409).json({
        success: false,
        error: 'Document key already exists.'
      });
    }
    next(error);
  }
}

export function getOneDocument(req, res, next) {
  try {
    const params = getParams(req);
    const document = getDocument(
      params.userId,
      params.projectKey,
      params.collectionName,
      params.documentKey
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found.'
      });
    }

    return res.json({ success: true, document });
  } catch (error) {
    next(error);
  }
}

export function listDocuments(req, res, next) {
  try {
    const { userId, projectKey, collectionName } = getParams(req);
    const documents = getCollectionDocuments(
      userId, projectKey, collectionName
    );

    if (documents === null) {
      return res.status(404).json({
        success: false,
        error: 'Project or collection not found.'
      });
    }

    return res.json({ success: true, documents });
  } catch (error) {
    next(error);
  }
}

export function putDocument(req, res, next) {
  try {
    const { userId, projectKey, collectionName, documentKey } = getParams(req);
    const data = req.body?.data;

    if (!validDocumentData(data)) {
      return res.status(400).json({
        success: false,
        error: 'Document data must be a JSON object.'
      });
    }

    const document = updateDocument(
      userId, projectKey, collectionName, documentKey, data
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found.'
      });
    }

    return res.json({ success: true, document });
  } catch (error) {
    next(error);
  }
}

export function removeDocument(req, res, next) {
  try {
    const { userId, projectKey, collectionName, documentKey } = getParams(req);
    const deleted = deleteDocument(
      userId, projectKey, collectionName, documentKey
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Document not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Document deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
}

console.log('NEXORA DOCUMENT CONTROLLER: READY');
