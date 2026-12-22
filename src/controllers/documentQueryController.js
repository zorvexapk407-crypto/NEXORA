import { queryCollectionDocuments } from '../services/documentQueryService.js';

function parseInteger(value, fallback, minimum, maximum) {
  if (value === undefined) return fallback;

  if (!/^\d+$/.test(String(value))) return null;

  const number = Number(value);

  if (!Number.isSafeInteger(number)) return null;
  if (number < minimum || number > maximum) return null;

  return number;
}

function parseFilterValue(value) {
  if (typeof value !== 'string') return value;

  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;

  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) {
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }

  return value;
}

export function queryDocuments(req, res, next) {
  try {
    const { projectKey, collectionName } = req.params;
    const userId = Number(req.user.sub);
    const query = req.query;

    const search = query.search;

    if (search !== undefined &&
        (typeof search !== 'string' || search.length > 100)) {
      return res.status(400).json({
        success: false,
        error: 'Search must be a string of at most 100 characters.'
      });
    }

    const limit = parseInteger(query.limit, 20, 1, 100);
    const offset = parseInteger(query.offset, 0, 0, 1000000000);

    if (limit === null || offset === null) {
      return res.status(400).json({
        success: false,
        error: 'Invalid limit or offset.'
      });
    }

    const sortBy = query.sort;

    if (sortBy !== undefined &&
        (typeof sortBy !== 'string' ||
         !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(sortBy))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid sort field.'
      });
    }

    const order = query.order === undefined
      ? 'asc'
      : String(query.order).toLowerCase();

    if (!['asc', 'desc'].includes(order)) {
      return res.status(400).json({
        success: false,
        error: 'Order must be asc or desc.'
      });
    }

    const rawFilters = query.where ?? {};

    if (
      typeof rawFilters !== 'object' ||
      rawFilters === null ||
      Array.isArray(rawFilters) ||
      Object.keys(rawFilters).length > 10
    ) {
      return res.status(400).json({
        success: false,
        error: 'Where must contain at most 10 valid fields.'
      });
    }

    const filters = {};

    for (const [field, value] of Object.entries(rawFilters)) {
      if (
        !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(field) ||
        ['__proto__', 'constructor', 'prototype'].includes(field) ||
        typeof value !== 'string' ||
        value.length > 100
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid filter field or value.'
        });
      }

      filters[field] = parseFilterValue(value);
    }

    const result = queryCollectionDocuments(
      userId,
      projectKey,
      collectionName,
      {
        search,
        filters,
        sortBy,
        order,
        limit,
        offset
      }
    );

    if (result === null) {
      return res.status(404).json({
        success: false,
        error: 'Project or collection not found.'
      });
    }

    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
}

console.log('NEXORA DOCUMENT QUERY CONTROLLER: READY');
