import {
  createClientDocument,
  getClientDocument as getClientDocumentRecord,
  getClientDocuments,
  updateClientDocument,
  deleteClientDocument
} from '../services/clientDocumentService.js';

import {
  queryClientDocuments as runClientQuery
} from '../services/clientQueryService.js';

function validDocumentData(data) {
  return data !== null &&
    typeof data === 'object' &&
    !Array.isArray(data);
}

function getParams(req) {
  return {
    projectId: req.client.projectId,
    collectionName: req.params.collectionName,
    documentKey: req.params.documentKey
  };
}

export function postClientDocument(req, res, next) {
  try {
    const { projectId, collectionName } = getParams(req);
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

    const document = createClientDocument(
      projectId, collectionName, documentKey.trim(), data
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found.'
      });
    }

    return res.status(201).json({ success: true, document });
  } catch (error) {
    if (error.message?.includes('UNIQUE')) {
      return res.status(409).json({
        success: false,
        error: 'Document key already exists.'
      });
    }
    next(error);
  }
}

export function getClientDocument(req, res, next) {
  try {
    const { projectId, collectionName, documentKey } = getParams(req);

    const document = getClientDocumentRecord(
      projectId, collectionName, documentKey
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

export function listClientDocuments(req, res, next) {
  try {
    const { projectId, collectionName } = getParams(req);

    const documents = getClientDocuments(projectId, collectionName);

    if (documents === null) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found.'
      });
    }

    return res.json({ success: true, documents });
  } catch (error) {
    next(error);
  }
}

export function putClientDocument(req, res, next) {
  try {
    const { projectId, collectionName, documentKey } = getParams(req);
    const data = req.body?.data;

    if (!validDocumentData(data)) {
      return res.status(400).json({
        success: false,
        error: 'Document data must be a JSON object.'
      });
    }

    const document = updateClientDocument(
      projectId, collectionName, documentKey, data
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

export function removeClientDocument(req, res, next) {
  try {
    const { projectId, collectionName, documentKey } = getParams(req);

    const deleted = deleteClientDocument(
      projectId, collectionName, documentKey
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

function parseInteger(value, fallback, min, max) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;

  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max
    ? number
    : null;
}

function parseFilterValue(value) {
  if (typeof value !== 'string' || value.length > 100) return null;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  if (value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return value;
}

export function queryClientDocuments(req, res, next) {
  try {
    const { projectId, collectionName } = getParams(req);
    const {
      search,
      sortBy,
      order = 'asc',
      filters = {},
      limit: rawLimit,
      offset: rawOffset
    } = req.query;

    if (search !== undefined &&
        (typeof search !== 'string' || search.length > 100)) {
      return res.status(400).json({
        success: false,
        error: 'Search must be a string of at most 100 characters.'
      });
    }

    if (sortBy !== undefined &&
        (typeof sortBy !== 'string' ||
         !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(sortBy) ||
         ['__proto__', 'constructor', 'prototype'].includes(sortBy))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid sort field.'
      });
    }

    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({
        success: false,
        error: 'Order must be asc or desc.'
      });
    }

    const limit = parseInteger(rawLimit, 20, 1, 100);
    const offset = parseInteger(rawOffset, 0, 0, 1000000);

    if (limit === null || offset === null) {
      return res.status(400).json({
        success: false,
        error: 'Invalid limit or offset.'
      });
    }

    if (filters === null ||
        typeof filters !== 'object' ||
        Array.isArray(filters) ||
        Object.keys(filters).length > 10) {
      return res.status(400).json({
        success: false,
        error: 'Filters must be an object with at most 10 fields.'
      });
    }

    const parsedFilters = {};

    for (const [field, value] of Object.entries(filters)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(field) ||
          ['__proto__', 'constructor', 'prototype'].includes(field) ||
          typeof value !== 'string' ||
          value.length > 100) {
        return res.status(400).json({
          success: false,
          error: 'Invalid filter field or value.'
        });
      }

      parsedFilters[field] = parseFilterValue(value);
    }

    const result = runClientQuery(
      projectId,
      collectionName,
      { search, sortBy, order, filters: parsedFilters, limit, offset }
    );

    if (result === null) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found.'
      });
    }

    return res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

console.log('NEXORA CLIENT DOCUMENT CONTROLLER: READY');
