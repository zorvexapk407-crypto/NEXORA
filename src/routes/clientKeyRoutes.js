import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  postClientKeys,
  deleteClientKeys
} from '../controllers/clientKeyController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.post('/', postClientKeys);
router.delete('/', deleteClientKeys);

export default router;

console.log('NEXORA CLIENT KEY ROUTES: READY');
