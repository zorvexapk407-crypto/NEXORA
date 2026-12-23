import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadSingleFile } from '../middleware/storage/uploadMiddleware.js';
import {
  postStorageBucket,
  getStorageBuckets,
  getOneStorageBucket
} from '../controllers/storageBucketController.js';
import { postStorageFile, getStorageFiles, getStorageFileDetails, getStorageFileDownload, requireStorageBucket } from '../controllers/storageFileController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.post('/buckets', postStorageBucket);
router.get('/buckets', getStorageBuckets);
router.get('/buckets/:bucketName', getOneStorageBucket);

router.get(
  '/buckets/:bucketName/files',
  requireStorageBucket,
  getStorageFiles
);

router.get(
  '/buckets/:bucketName/files/:fileId',
  requireStorageBucket,
  getStorageFileDetails
);

router.get(
  '/buckets/:bucketName/files/:fileId/download',
  requireStorageBucket,
  getStorageFileDownload
);

router.post(
  '/buckets/:bucketName/files',
  requireStorageBucket,
  uploadSingleFile,
  postStorageFile
);

export default router;

console.log('NEXORA STORAGE BUCKET AND FILE ROUTES: READY');
