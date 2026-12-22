import { rateLimit } from 'express-rate-limit';

export const clientLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many client API requests. Please try again later.'
  }
});

console.log('NEXORA CLIENT RATE LIMITER: READY');
