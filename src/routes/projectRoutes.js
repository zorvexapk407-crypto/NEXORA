import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  postProject,
  listProjects,
  getProject,
  putProject,
  removeProject
} from '../controllers/projectController.js';

const router = Router();

router.use(requireAuth);

router.post('/', postProject);
router.get('/', listProjects);
router.get('/:projectKey', getProject);
router.put('/:projectKey', putProject);
router.delete('/:projectKey', removeProject);

export default router;
