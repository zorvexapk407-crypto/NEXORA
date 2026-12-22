import {
  createStorageBucket,
  getStorageBucket,
  listStorageBuckets
} from '../services/storageBucketService.js';

function getOwnerParams(req) {
  return {
    userId: Number(req.user?.sub),
    projectKey: req.params.projectKey
  };
}

export function postStorageBucket(req, res, next) {
  try {
    const { userId, projectKey } = getOwnerParams(req);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid authentication token.'
      });
    }

    const bucket = createStorageBucket(
      userId,
      projectKey,
      req.body
    );

    if (!bucket) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Storage bucket created successfully.',
      bucket
    });
  } catch (error) {
    if (error.message === 'INVALID_STORAGE_BUCKET') {
      return res.status(400).json({
        success: false,
        error: 'Invalid storage bucket settings.'
      });
    }

    if (error.message === 'STORAGE_BUCKET_ALREADY_EXISTS') {
      return res.status(409).json({
        success: false,
        error: 'Storage bucket already exists.'
      });
    }

    next(error);
  }
}

export function getStorageBuckets(req, res, next) {
  try {
    const { userId, projectKey } = getOwnerParams(req);
    const buckets = listStorageBuckets(userId, projectKey);

    if (buckets === null) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.json({
      success: true,
      buckets
    });
  } catch (error) {
    next(error);
  }
}

export function getOneStorageBucket(req, res, next) {
  try {
    const { userId, projectKey } = getOwnerParams(req);

    const bucket = getStorageBucket(
      userId,
      projectKey,
      req.params.bucketName
    );

    if (!bucket) {
      return res.status(404).json({
        success: false,
        error: 'Storage bucket not found.'
      });
    }

    return res.json({
      success: true,
      bucket
    });
  } catch (error) {
    next(error);
  }
}

console.log('NEXORA STORAGE BUCKET CONTROLLER: READY');
