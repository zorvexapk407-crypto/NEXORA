import { db } from '../database/db.js';

const ALLOWED_SORT_FIELDS = new Set([
  'document_key',
  'created_at',
  'updated_at'
]);

export function queryCollectionDocuments(
  userId,
  projectKey,
  collectionName,
  options = {}
) {
  const {
    search,
    filters = {},
    sortBy,
    order = 'asc',
    limit = 20,
    offset = 0
  } = options;

  const collectionStatement = db.prepare(`
    SELECT c.id
    FROM collections c
    JOIN projects p ON p.id = c.project_id
    WHERE p.user_id = ?
      AND p.project_key = ?
      AND c.name = ?
  `);

  let collectionId;

  try {
    collectionStatement.bind([
      userId,
      projectKey,
      collectionName
    ]);

    if (!collectionStatement.step()) return null;

    collectionId = collectionStatement.getAsObject().id;
  } finally {
    collectionStatement.free();
  }

  const conditions = ['collection_id = ?'];
  const parameters = [collectionId];

  if (search) {
    conditions.push(
      '(LOWER(document_key) LIKE ? OR LOWER(data) LIKE ?)'
    );

    const term = `%${search.toLowerCase()}%`;
    parameters.push(term, term);
  }

  for (const [field, expected] of Object.entries(filters)) {
    const jsonPath = '$.' + field;

    conditions.push('json_extract(data, ?) = ?');
    parameters.push(jsonPath, expected);
  }

  const whereClause = conditions.join(' AND ');

  const countStatement = db.prepare(`
    SELECT COUNT(*) AS total
    FROM documents
    WHERE ${whereClause}
  `);

  let total;

  try {
    countStatement.bind(parameters);
    countStatement.step();
    total = countStatement.getAsObject().total;
  } finally {
    countStatement.free();
  }

  let sortColumn = 'created_at';

  if (sortBy) {
    if (ALLOWED_SORT_FIELDS.has(sortBy)) {
      sortColumn = sortBy;
    } else {
      sortColumn = "json_extract(data, '$." + sortBy + "')";
    }
  }

  const direction = order === 'desc' ? 'DESC' : 'ASC';

  const queryStatement = db.prepare(`
    SELECT document_key, data, created_at, updated_at
    FROM documents
    WHERE ${whereClause}
    ORDER BY ${sortColumn} ${direction}
    LIMIT ? OFFSET ?
  `);

  const queryParameters = [...parameters, limit, offset];
  const documents = [];

  try {
    queryStatement.bind(queryParameters);

    while (queryStatement.step()) {
      const row = queryStatement.getAsObject();

      documents.push({
        ...row,
        data: JSON.parse(row.data)
      });
    }
  } finally {
    queryStatement.free();
  }

  return {
    documents,
    total,
    limit,
    offset,
    hasMore: offset + documents.length < total
  };
}

console.log('NEXORA SQL QUERY SERVICE: READY');
