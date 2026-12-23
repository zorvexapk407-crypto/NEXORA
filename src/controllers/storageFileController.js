import { getStorageBucket } from '../services/storageBucketService.js';
import { storeUploadedFile } from '../services/storageFileService.js';
import { listStorageFiles } from '../services/storageFileQueryService.js';
import { getStorageFile } from '../services/storageFileQueryService.js';
import { getStorageFileForDownload } from '../services/storageFileQueryService.js';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

export function requireStorageBucket(req, res, next) {
  const userId = Number(req.user?.sub);
  const { projectKey, bucketName } = req.params;

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(401).json({
      success: false,
      error: 'Invalid authentication token.'
    });
  }

  const bucket = getStorageBucket(userId, projectKey, bucketName);

  if (!bucket) {
    return res.status(404).json({
      success: false,
      error: 'Storage bucket not found.'
    });
  }

  req.storageBucket = bucket;
  next();
}

export async function postStorageFile(req, res, next) {
  try {
    const userId = Number(req.user?.sub);
    const { projectKey, bucketName } = req.params;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid authentication token.'
      });
    }

    const bucket = req.storageBucket;

    if (!bucket) {
      return res.status(404).json({
        success: false,
        error: 'Storage bucket not found.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'A file is required.'
      });
    }

    const file = await storeUploadedFile(bucket, req.file);

    return res.status(201).json({
      success: true,
      message: 'File uploaded successfully.',
      file
    });
  } catch (error) {
    if (error.message === 'STORAGE_FILE_TOO_LARGE') {
      return res.status(413).json({
        success: false,
        error: 'File exceeds the allowed size limit.'
      });
    }

    if (
      error.message === 'UNSUPPORTED_FILE_TYPE' ||
      error.message === 'STORAGE_MIME_TYPE_NOT_ALLOWED'
    ) {
      return res.status(415).json({
        success: false,
        error: 'This file type is not allowed.'
      });
    }

    next(error);
  }
}


export function getStorageFiles(req, res, next) {
  try {
    const bucket = req.storageBucket;

    if (!bucket) {
      return res.status(404).json({
        success: false,
        error: 'Storage bucket not found.'
      });
    }

    function parseInteger(value, fallback, minimum, maximum) {
      if (value === undefined) return fallback;
      if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;

      const number = Number(value);

      if (!Number.isSafeInteger(number)) return null;
      if (number < minimum || number > maximum) return null;

      return number;
    }

    const limit = parseInteger(req.query.limit, 20, 1, 100);
    const offset = parseInteger(req.query.offset, 0, 0, 1000000000);

    if (limit === null || offset === null) {
      return res.status(400).json({
        success: false,
        error: 'Invalid limit or offset.'
      });
    }

    const result = listStorageFiles(bucket.id, { limit, offset });

    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
}


export function getStorageFileDetails(req, res, next) {
  try {
    const bucket = req.storageBucket;
    const fileId = Number(req.params.fileId);

    if (!Number.isSafeInteger(fileId) || fileId < 1) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file ID.'
      });
    }

    const file = getStorageFile(bucket.id, fileId);

    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'Storage file not found.'
      });
    }

    return res.status(200).json({
      success: true,
      file
    });
  } catch (error) {
    next(error);
  }
}


export async function getStorageFileDownload(req, res, next) {
  try {
    const rawFileId = req.params.fileId;

    if (typeof rawFileId !== 'string' || !/^\d+$/.test(rawFileId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file ID.'
      });
    }

    const fileId = Number(rawFileId);

    if (!Number.isSafeInteger(fileId) || fileId < 1) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file ID.'
      });
    }

    const bucket = req.storageBucket;
    const file = getStorageFileForDownload(bucket.id, fileId);

    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'Storage file not found.'
      });
    }

    const storageRoot = path.resolve(process.cwd(), 'data', 'storage');
    const bucketDirectory = path.resolve(storageRoot, `bucket-${bucket.id}`);

    if (typeof file.storagePath !== 'string' || !file.storagePath) {
      return res.status(404).json({
        success: false,
        error: 'Storage file not found.'
      });
    }

    const filePath = path.resolve(storageRoot, file.storagePath);
    const rootRelative = path.relative(storageRoot, filePath);
    const bucketRelative = path.relative(bucketDirectory, filePath);

    if (
      !rootRelative || rootRelative.startsWith('..') || path.isAbsolute(rootRelative) ||
      !bucketRelative || bucketRelative.startsWith('..') || path.isAbsolute(bucketRelative)
    ) {
      return res.status(404).json({
        success: false,
        error: 'Storage file not found.'
      });
    }

    const realBucket = await fs.realpath(bucketDirectory);
    const realFile = await fs.realpath(filePath);
    const realRelative = path.relative(realBucket, realFile);

    if (
      !realRelative || realRelative.startsWith('..') ||
      path.isAbsolute(realRelative)
    ) {
      return res.status(404).json({
        success: false,
        error: 'Storage file not found.'
      });
    }

    const stat = await fs.stat(realFile);

    if (!stat.isFile()) {
      return res.status(404).json({
        success: false,
        error: 'Storage file not found.'
      });
    }

    const safeName = path.basename(String(file.originalName || `file-${file.id}`))
      .replace(/[\r\n"]/g, '_') || `file-${file.id}`;

    const encodedName = encodeURIComponent(safeName)
      .replace(/['()*]/g, char =>
        `%${char.charCodeAt(0).toString(16).toUpperCase()}`
      );

    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="file-${file.id}"; filename*=UTF-8''${encodedName}`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const stream = createReadStream(realFile);

    stream.on('error', error => {
      if (res.headersSent) {
        res.destroy(error);
      } else {
        next(error);
      }
    });

    stream.pipe(res);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return res.status(404).json({
        success: false,
        error: 'Storage file not found.'
      });
    }

    next(error);
  }
}

console.log('NEXORA STORAGE FILE CONTROLLER: READY');
