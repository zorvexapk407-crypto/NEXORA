import {
  createCollection,
  getProjectCollections
} from '../services/collectionService.js';

export function postCollection(req, res, next) {
  try {
    const name = req.body?.name;

    if (typeof name !== 'string' || !name.trim() || name.trim().length > 64) {
      return res.status(400).json({
        success: false,
        error: 'Collection name must be between 1 and 64 characters.'
      });
    }

    const collection = createCollection(
      Number(req.user.sub),
      req.params.projectKey,
      name.trim()
    );

    if (!collection) {
      return res.status(404).json({
        success: false,
        error: 'Project not found or collection already exists.'
      });
    }

    return res.status(201).json({
      success: true,
      collection
    });
  } catch (error) {
    next(error);
  }
}

export function listCollections(req, res, next) {
  try {
    const userId = Number(req.user.sub);
    const projectKey = req.params.projectKey;

    const collections = getProjectCollections(userId, projectKey);

    return res.json({
      success: true,
      collections
    });
  } catch (error) {
    next(error);
  }
}

console.log('NEXORA COLLECTION CONTROLLER: READY');
