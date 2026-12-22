import {
  createClientKeys,
  revokeClientKeys
} from '../services/clientKeyService.js';

export function postClientKeys(req, res, next) {
  try {
    const userId = Number(req.user.sub);
    const projectKey = req.params.projectKey;

    if (!Number.isSafeInteger(userId) || userId < 1) {
      return res.status(401).json({
        success: false,
        error: 'Invalid owner authentication.'
      });
    }

    if (typeof projectKey !== 'string' || !projectKey.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Valid project key required.'
      });
    }

    const keys = createClientKeys(userId, projectKey);

    if (!keys) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Client keys generated. Save the secret key securely.',
      keys
    });
  } catch (error) {
    next(error);
  }
}

export function deleteClientKeys(req, res, next) {
  try {
    const userId = Number(req.user.sub);
    const projectKey = req.params.projectKey;

    if (!Number.isSafeInteger(userId) || userId < 1) {
      return res.status(401).json({
        success: false,
        error: 'Invalid owner authentication.'
      });
    }

    if (typeof projectKey !== 'string' || !projectKey.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Valid project key required.'
      });
    }

    const revoked = revokeClientKeys(userId, projectKey);

    if (revoked === null) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.status(200).json({
      success: true,
      revoked,
      message: revoked
        ? 'Client keys revoked successfully.'
        : 'No active client keys found.'
    });
  } catch (error) {
    next(error);
  }
}

console.log('NEXORA CLIENT KEY CONTROLLER: READY');
