import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const TEMP_DIR = path.resolve(
  process.cwd(),
  'data',
  'storage',
  '.tmp'
);

fs.mkdirSync(TEMP_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, TEMP_DIR);
  },

  filename(req, file, callback) {
    callback(null, `${randomBytes(24).toString('hex')}.upload`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1
  }
});

export const uploadSingleFile = upload.single('file');

console.log('NEXORA STORAGE UPLOAD MIDDLEWARE: READY');
