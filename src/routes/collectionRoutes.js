import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  postCollection,
  listCollections
} from '../controllers/collectionController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.post('/', postCollection);
router.get('/', listCollections);

export default router;
