import { db } from '../database/db.js';

const ALLOWED_PERMISSIONS = new Set([
  'read',
  'create',
  'update',
  'delete'
]);

export function requireClientPermission(permission) {
  if (!ALLOWED_PERMISSIONS.has(permission)) {
    throw new Error('Invalid client permission.');
  }

  return function clientPermissionMiddleware(req, res, next) {
    try {
      if (!req.client || !Number.isSafeInteger(req.client.projectId)) {
        return res.status(401).json({
          success: false,
          error: 'Client authentication required.'
        });
      }

      const statement = db.prepare(`
        SELECT rules
        FROM project_security_rules
        WHERE project_id = ?
      `);

      let rules;

      try {
        statement.bind([req.client.projectId]);

        rules = statement.step()
          ? JSON.parse(statement.getAsObject().rules)
          : null;
      } finally {
        statement.free();
      }

      if (
        !rules ||
        typeof rules !== 'object' ||
        rules[permission] !== true
      ) {
        return res.status(403).json({
          success: false,
          error: `Client ${permission} permission denied.`
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

console.log('NEXORA CLIENT PERMISSION MIDDLEWARE: READY');
