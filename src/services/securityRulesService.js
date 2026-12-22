import { db, saveDatabase } from '../database/db.js';

export const DEFAULT_SECURITY_RULES = Object.freeze({
  read: false,
  create: false,
  update: false,
  delete: false
});

const RULE_KEYS = Object.keys(DEFAULT_SECURITY_RULES);

function findOwnedProject(userId, projectKey) {
  const statement = db.prepare(`
    SELECT id
    FROM projects
    WHERE user_id = ? AND project_key = ?
  `);

  try {
    statement.bind([userId, projectKey]);
    return statement.step() ? statement.getAsObject().id : null;
  } finally {
    statement.free();
  }
}

export function validateSecurityRules(rules) {
  if (
    rules === null ||
    typeof rules !== 'object' ||
    Array.isArray(rules)
  ) {
    return false;
  }

  const keys = Object.keys(rules);

  if (
    keys.length !== RULE_KEYS.length ||
    !RULE_KEYS.every(key => keys.includes(key))
  ) {
    return false;
  }

  return RULE_KEYS.every(key => typeof rules[key] === 'boolean');
}

export function getSecurityRules(userId, projectKey) {
  const projectId = findOwnedProject(userId, projectKey);

  if (!projectId) return null;

  const select = db.prepare(`
    SELECT rules, created_at, updated_at
    FROM project_security_rules
    WHERE project_id = ?
  `);

  try {
    select.bind([projectId]);

    if (select.step()) {
      const record = select.getAsObject();

      return {
        rules: JSON.parse(record.rules),
        createdAt: record.created_at,
        updatedAt: record.updated_at
      };
    }
  } finally {
    select.free();
  }

  const insert = db.prepare(`
    INSERT INTO project_security_rules (project_id, rules)
    VALUES (?, ?)
  `);

  try {
    insert.run([
      projectId,
      JSON.stringify(DEFAULT_SECURITY_RULES)
    ]);
    saveDatabase();
  } finally {
    insert.free();
  }

  return getSecurityRules(userId, projectKey);
}

export function updateSecurityRules(userId, projectKey, rules) {
  if (!validateSecurityRules(rules)) {
    throw new Error('INVALID_SECURITY_RULES');
  }

  const projectId = findOwnedProject(userId, projectKey);

  if (!projectId) return null;

  const statement = db.prepare(`
    INSERT INTO project_security_rules (project_id, rules)
    VALUES (?, ?)
    ON CONFLICT(project_id) DO UPDATE SET
      rules = excluded.rules,
      updated_at = CURRENT_TIMESTAMP
  `);

  try {
    statement.run([projectId, JSON.stringify(rules)]);
    saveDatabase();
  } finally {
    statement.free();
  }

  return getSecurityRules(userId, projectKey);
}

console.log('NEXORA SECURITY RULES SERVICE: READY');
