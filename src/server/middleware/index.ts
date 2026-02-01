/**
 * Middleware exports
 * Central export point for all middleware
 */

export {
  authenticateJWT,
  optionalAuthenticateJWT,
  requirePermissions,
  generateToken,
} from './auth.js';

export type { JWTPayload, AuthenticatedRequest } from './auth.js';

export {
  userRateLimiter,
  llmRateLimiter,
  globalRateLimiter,
  authRateLimiter,
  createRateLimiter,
} from './rateLimit.js';

export {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  setupUnhandledRejectionHandler,
  setupUncaughtExceptionHandler,
  AppError,
} from './errorHandler.js';

// Re-export logger from Logger service
export { logger } from '../services/Logger.js';

export {
  helmetMiddleware,
  corsMiddleware,
  additionalSecurityHeaders,
  trustProxyMiddleware,
  sanitizeInput,
  requestSizeLimiter,
} from './security.js';

export {
  compressionMiddleware,
  compressionHeaders,
} from './compression.js';
