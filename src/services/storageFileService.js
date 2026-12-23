import { db, saveDatabase } from '../database/db.js';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileTypeFromFile } from 'file-type';

const STORAGE_ROOT = path.resolve(process.cwd(), 'data', 'storage');
const TEMP_ROOT = path.resolve(STORAGE_ROOT, '.tmp');
const GLOBAL_MAX_SIZE = 10 * 1024 * 1024;

function isInsideDirectory(parent, target) {
  const relative = path.relative(parent, target);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function cleanOriginalName(name) {
  return path.basename(String(name || 'file'))
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .slice(0, 255) || 'file';
}

export async function storeUploadedFile(bucket, uploadedFile) {
  if (!bucket || !Number.isSafeInteger(bucket.id) || bucket.id < 1) {
    throw new Error('INVALID_STORAGE_BUCKET');
  }

  if (!uploadedFile?.path || !Number.isSafeInteger(uploadedFile.size)) {
    throw new Error('INVALID_UPLOAD_FILE');
  }

  const tempPath = path.resolve(uploadedFile.path);

  if (!isInsideDirectory(TEMP_ROOT, tempPath)) {
    throw new Error('INVALID_TEMP_FILE_PATH');
  }

  let finalPath = null;
  let objectKey = null;
  let transactionStarted = false;
  let recordInserted = false;

  try {
    const stat = await fs.stat(tempPath);

    if (!stat.isFile() || stat.size < 1 || stat.size !== uploadedFile.size) {
      throw new Error('INVALID_UPLOAD_FILE');
    }

    const maxSize = Math.min(
      Number(bucket.maxFileSize),
      GLOBAL_MAX_SIZE
    );

    if (!Number.isSafeInteger(maxSize) || maxSize < 1 || stat.size > maxSize) {
      throw new Error('STORAGE_FILE_TOO_LARGE');
    }

    const detected = await fileTypeFromFile(tempPath);

    if (!detected?.mime || !/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(detected.mime)) {
      throw new Error('UNSUPPORTED_FILE_TYPE');
    }

    const allowedTypes = Array.isArray(bucket.allowedMimeTypes)
      ? bucket.allowedMimeTypes
      : [];

    if (!allowedTypes.includes(detected.mime)) {
      throw new Error('STORAGE_MIME_TYPE_NOT_ALLOWED');
    }

    const extension = /^[a-z0-9]{1,12}$/i.test(detected.ext || '')
      ? `.${detected.ext.toLowerCase()}`
      : '';

    objectKey = `${randomBytes(24).toString('hex')}${extension}`;
    const bucketDirectory = path.resolve(STORAGE_ROOT, `bucket-${bucket.id}`);

    if (!isInsideDirectory(STORAGE_ROOT, bucketDirectory)) {
      throw new Error('INVALID_STORAGE_PATH');
    }

    await fs.mkdir(bucketDirectory, { recursive: true });

    finalPath = path.resolve(bucketDirectory, objectKey);

    if (!isInsideDirectory(bucketDirectory, finalPath)) {
      throw new Error('INVALID_STORAGE_PATH');
    }

    await fs.rename(tempPath, finalPath);

    const storagePath = path.relative(STORAGE_ROOT, finalPath);

    db.run('BEGIN TRANSACTION');
    transactionStarted = true;

    db.run(
      `INSERT INTO storage_files
       (bucket_id, object_key, original_name, mime_type, size_bytes, storage_path, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        bucket.id,
        objectKey,
        cleanOriginalName(uploadedFile.originalname),
        detected.mime,
        stat.size,
        storagePath,
        JSON.stringify({ extension: detected.ext || null })
      ]
    );
    recordInserted = true;

    db.run('COMMIT');
    transactionStarted = false;

    saveDatabase();
    recordInserted = false;

    return {
      objectKey,
      originalName: cleanOriginalName(uploadedFile.originalname),
      mimeType: detected.mime,
      sizeBytes: stat.size,
      created: true
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        db.run('ROLLBACK');
      } catch {}
    }

    if (recordInserted) {
      try {
        db.run(
          'DELETE FROM storage_files WHERE bucket_id = ? AND object_key = ?',
          [bucket.id, objectKey]
        );
        saveDatabase();
      } catch (rollbackError) {
        console.error('NEXORA STORAGE FILE ROLLBACK ERROR:', rollbackError);
      }
    }

    if (finalPath) {
      await fs.unlink(finalPath).catch(() => {});
    }

    throw error;
  } finally {
    await fs.unlink(tempPath).catch(() => {});
  }
}

console.log('NEXORA STORAGE FILE SERVICE: READY');
