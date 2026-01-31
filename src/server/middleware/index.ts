/**
 * Middleware exports
 * Central export point for all middleware
 */

export {
  authenticateJWT,
  optionalAuthenticateJWT,
  requirePermissions,
  generateToken,
} from './auth';

export type { JWTPayload, AuthenticatedRequest } from './auth';

export {
  userRateLimiter,
  llmRateLimiter,
  globalRateLimiter,
  authRateLimiter,
  createRateLimiter,
} from './rateLimit';

export {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  setupUnhandledRejectionHandler,
  setupUncaughtExceptionHandler,
  AppError,
  logger,
} from './errorHandler';

export {
  helmetMiddleware,
  corsMiddleware,
  additionalSecurityHeaders,
  trustProxyMiddleware,
  sanitizeInput,
  requestSizeLimiter,
} from './security';
