/**
 * Error Handling Middleware - Global error handler
 * 
 * Features:
 * - Catch all unhandled errors
 * - Map error types to appropriate HTTP status codes
 * - Return structured error responses
 * - Log errors with Winston including stack traces and context
 */

// Type declarations for Node.js globals
declare const console: any;
declare const process: any;

import { Request, Response, NextFunction } from 'express';
import winston from 'winston';
import { ErrorCode, getErrorMessage } from '../../shared/constants/errors';
import { AuthenticatedRequest } from './auth';

/**
 * Custom application error class
 */
export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;
  public details?: any;

  constructor(
    code: string,
    message: string,
    statusCode: number = 500,
    details?: any
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Configure Winston logger for error logging
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'ai-financial-modeler' },
  transports: [
    // Write all logs to console
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    // Write error logs to file
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Write all logs to combined file
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// Don't log to files in test environment
if (process.env.NODE_ENV === 'test') {
  logger.clear();
  logger.add(
    new winston.transports.Console({
      silent: true,
    })
  );
}

/**
 * Map error types to HTTP status codes
 */
function getStatusCode(error: any): number {
  // If error has statusCode property, use it
  if (error.statusCode) {
    return error.statusCode;
  }

  // Map error codes to status codes
  const errorCodeMap: Record<string, number> = {
    [ErrorCode.FORBIDDEN_PATTERN]: 400,
    [ErrorCode.INVALID_API]: 400,
    [ErrorCode.SECURITY_VIOLATION]: 403,
    [ErrorCode.INVALID_CODE_SYNTAX]: 400,
    [ErrorCode.INVALID_RANGE_ADDRESS]: 400,
    [ErrorCode.INVALID_PARAMETERS]: 400,
    [ErrorCode.OFFICE_JS_ERROR]: 500,
    [ErrorCode.EXECUTION_TIMEOUT]: 408,
    [ErrorCode.EXECUTION_FAILED]: 500,
    [ErrorCode.RATE_LIMIT_EXCEEDED]: 429,
    [ErrorCode.API_KEY_EXHAUSTED]: 503,
    [ErrorCode.NETWORK_ERROR]: 503,
    [ErrorCode.WEBSOCKET_ERROR]: 500,
    [ErrorCode.LLM_GENERATION_FAILED]: 500,
    [ErrorCode.LLM_TIMEOUT]: 408,
    [ErrorCode.UNKNOWN_ERROR]: 500,
    [ErrorCode.INTERNAL_SERVER_ERROR]: 500,
  };

  if (error.code && errorCodeMap[error.code]) {
    return errorCodeMap[error.code];
  }

  // Map common error names to status codes
  if (error.name === 'ValidationError') return 400;
  if (error.name === 'UnauthorizedError') return 401;
  if (error.name === 'ForbiddenError') return 403;
  if (error.name === 'NotFoundError') return 404;
  if (error.name === 'ConflictError') return 409;
  if (error.name === 'TimeoutError') return 408;

  // Default to 500
  return 500;
}

/**
 * Get error code from error object
 */
function getErrorCode(error: any): ErrorCode {
  if (error.code && Object.values(ErrorCode).includes(error.code)) {
    return error.code;
  }

  // Map error names to error codes
  if (error.name === 'ValidationError') return ErrorCode.INVALID_PARAMETERS;
  if (error.name === 'TimeoutError') return ErrorCode.EXECUTION_TIMEOUT;

  return ErrorCode.INTERNAL_SERVER_ERROR;
}

/**
 * Global error handling middleware
 * Must be registered after all routes
 */
export function errorHandler(
  error: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const authReq = req as AuthenticatedRequest;
  const statusCode = getStatusCode(error);
  const errorCode = getErrorCode(error);
  const message = error.message || getErrorMessage(errorCode);

  // Build error context for logging
  const errorContext = {
    statusCode,
    errorCode,
    message,
    path: req.path,
    method: req.method,
    userId: authReq.user?.userId,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    timestamp: new Date().toISOString(),
    stack: error.stack,
    details: error.details,
  };

  // Log error with appropriate level
  if (statusCode >= 500) {
    logger.error('Server error', errorContext);
  } else if (statusCode >= 400) {
    logger.warn('Client error', errorContext);
  } else {
    logger.info('Error handled', errorContext);
  }

  // Build error response
  const errorResponse: any = {
    error: getErrorName(statusCode),
    message,
    code: errorCode,
    timestamp: new Date().toISOString(),
  };

  // Add details in development mode
  if (process.env.NODE_ENV === 'development') {
    errorResponse.details = error.details;
    errorResponse.stack = error.stack;
    errorResponse.path = req.path;
  }

  // Add details if provided
  if (error.details) {
    errorResponse.details = error.details;
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
}

/**
 * Get error name from status code
 */
function getErrorName(statusCode: number): string {
  const errorNames: Record<number, string> = {
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    408: 'Request Timeout',
    409: 'Conflict',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
    503: 'Service Unavailable',
  };

  return errorNames[statusCode] || 'Error';
}

/**
 * Async error wrapper - wraps async route handlers to catch errors
 * Usage: app.get('/route', asyncHandler(async (req, res) => { ... }))
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * 404 Not Found handler
 * Should be registered after all routes but before error handler
 */
export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const error = new AppError(
    'NOT_FOUND',
    `Route not found: ${req.method} ${req.path}`,
    404
  );

  next(error);
}

/**
 * Unhandled rejection handler
 * Catches unhandled promise rejections
 */
export function setupUnhandledRejectionHandler(): void {
  process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
    logger.error('Unhandled Promise Rejection', {
      reason: reason?.message || reason,
      stack: reason?.stack,
      promise,
    });

    // In production, you might want to exit the process
    if (process.env.NODE_ENV === 'production') {
      console.error('Unhandled rejection. Shutting down gracefully...');
      process.exit(1);
    }
  });
}

/**
 * Uncaught exception handler
 * Catches uncaught exceptions
 */
export function setupUncaughtExceptionHandler(): void {
  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception', {
      message: error.message,
      stack: error.stack,
    });

    // Exit process on uncaught exception
    console.error('Uncaught exception. Shutting down...');
    process.exit(1);
  });
}

/**
 * Export logger for use in other modules
 */
export { logger };
