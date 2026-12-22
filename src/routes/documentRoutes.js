import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { queryDocuments } from '../controllers/documentQueryController.js';
import {
  postDocument,
  getOneDocument,
  listDocuments,
  putDocument,
  removeDocument
} from '../controllers/documentController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);
router.get('/query', queryDocuments);

router.post('/', postDocument);
router.get('/', listDocuments);
router.get('/:documentKey', getOneDocument);
router.put('/:documentKey', putDocument);
router.delete('/:documentKey', removeDocument);

export default router;
