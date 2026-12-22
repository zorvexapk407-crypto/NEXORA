import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { db, saveDatabase } from '../database/db.js';

function hashSecretKey(secretKey) {
  return createHash('sha256')
    .update(secretKey, 'utf8')
    .digest('hex');
}

function findOwnedProject(userId, projectKey) {
  const statement = db.prepare(`
    SELECT id
    FROM projects
    WHERE user_id = ? AND project_key = ?
  `);

  try {
    statement.bind([userId, projectKey]);
    return statement.step()
      ? statement.getAsObject().id
      : null;
  } finally {
    statement.free();
  }
}

export function createClientKeys(userId, projectKey) {
  const projectId = findOwnedProject(userId, projectKey);

  if (!projectId) return null;

  const publicKey = `nx_pub_${randomBytes(24).toString('hex')}`;
  const secretKey = `nx_sec_${randomBytes(32).toString('hex')}`;
  const secretKeyHash = hashSecretKey(secretKey);

  const statement = db.prepare(`
    INSERT INTO project_api_keys (
      project_id,
      public_key,
      secret_key_hash,
      revoked_at
    )
    VALUES (?, ?, ?, NULL)
    ON CONFLICT(project_id) DO UPDATE SET
      public_key = excluded.public_key,
      secret_key_hash = excluded.secret_key_hash,
      updated_at = CURRENT_TIMESTAMP,
      revoked_at = NULL
  `);

  try {
    statement.run([
      projectId,
      publicKey,
      secretKeyHash
    ]);

    saveDatabase();

    return {
      publicKey,
      secretKey,
      warning: 'Store the secret key securely. It cannot be retrieved again.'
    };
  } finally {
    statement.free();
  }
}

export function verifyPublicKey(publicKey) {
  if (typeof publicKey !== 'string' || !publicKey.startsWith('nx_pub_')) {
    return null;
  }

  const statement = db.prepare(`
    SELECT project_id
    FROM project_api_keys
    WHERE public_key = ? AND revoked_at IS NULL
  `);

  try {
    statement.bind([publicKey]);
    return statement.step()
      ? statement.getAsObject().project_id
      : null;
  } finally {
    statement.free();
  }
}

export function verifySecretKey(projectId, secretKey) {
  if (
    !Number.isSafeInteger(projectId) ||
    projectId < 1 ||
    typeof secretKey !== 'string' ||
    !secretKey.startsWith('nx_sec_')
  ) {
    return false;
  }

  const statement = db.prepare(`
    SELECT secret_key_hash
    FROM project_api_keys
    WHERE project_id = ? AND revoked_at IS NULL
  `);

  try {
    statement.bind([projectId]);

    if (!statement.step()) return false;

    const record = statement.getAsObject();
    const suppliedHash = hashSecretKey(secretKey);

    const expected = Buffer.from(record.secret_key_hash, 'hex');
    const supplied = Buffer.from(suppliedHash, 'hex');

    if (expected.length !== 32 || supplied.length !== 32) {
      return false;
    }

    return timingSafeEqual(expected, supplied);
  } finally {
    statement.free();
  }
}

console.log('NEXORA CLIENT KEY SERVICE: READY');

export function revokeClientKeys(userId, projectKey) {
  const projectId = findOwnedProject(userId, projectKey);

  if (!projectId) return null;

  const statement = db.prepare(`
    UPDATE project_api_keys
    SET revoked_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE project_id = ? AND revoked_at IS NULL
  `);

  try {
    statement.run([projectId]);

    const revoked = db.getRowsModified() > 0;

    if (revoked) {
      saveDatabase();
    }

    return revoked;
  } finally {
    statement.free();
  }
}
