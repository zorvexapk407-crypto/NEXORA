import { Router } from 'express';

import { clientLimiter } from '../middleware/clientRateLimiter.js';
import { requireClientAuth } from '../middleware/clientAuth.js';
import { requireClientPermission } from '../middleware/clientPermission.js';

import {
  postClientDocument,
  getClientDocument,
  listClientDocuments,
  putClientDocument,
  removeClientDocument,
  queryClientDocuments
} from '../controllers/clientDocumentController.js';

const router = Router({ mergeParams: true });

router.use(clientLimiter);
router.use(requireClientAuth);

router.get(
  '/query',
  requireClientPermission('read'),
  queryClientDocuments
);

router.post(
  '/',
  requireClientPermission('create'),
  postClientDocument
);

router.get(
  '/',
  requireClientPermission('read'),
  listClientDocuments
);

router.get(
  '/:documentKey',
  requireClientPermission('read'),
  getClientDocument
);

router.put(
  '/:documentKey',
  requireClientPermission('update'),
  putClientDocument
);

router.delete(
  '/:documentKey',
  requireClientPermission('delete'),
  removeClientDocument
);

export default router;

console.log('NEXORA CLIENT DOCUMENT ROUTES: READY');
