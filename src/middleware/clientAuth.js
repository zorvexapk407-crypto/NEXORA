import { verifyPublicKey } from '../services/clientKeyService.js';

export function requireClientAuth(req, res, next) {
  const publicKey = req.headers['x-nexora-public-key'];

  if (!publicKey || typeof publicKey !== 'string') {
    return res.status(401).json({
      success: false,
      error: 'NEXORA Public Client Key required.'
    });
  }

  const projectId = verifyPublicKey(publicKey);

  if (!projectId) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or revoked Public Client Key.'
    });
  }

  req.client = { projectId };

  next();
}

console.log('NEXORA CLIENT AUTH MIDDLEWARE: READY');
