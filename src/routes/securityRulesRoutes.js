import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getProjectSecurityRules,
  putProjectSecurityRules
} from '../controllers/securityRulesController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get('/', getProjectSecurityRules);
router.put('/', putProjectSecurityRules);

export default router;
