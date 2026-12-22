import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  postStorageBucket,
  getStorageBuckets,
  getOneStorageBucket
} from '../controllers/storageBucketController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.post('/buckets', postStorageBucket);
router.get('/buckets', getStorageBuckets);
router.get('/buckets/:bucketName', getOneStorageBucket);

export default router;

console.log('NEXORA STORAGE BUCKET ROUTES: READY');
