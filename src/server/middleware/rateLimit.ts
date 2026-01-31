/**
 * Rate Limiting Middleware - Throttle API requests
 * 
 * Features:
 * - 100 requests per minute per user
 * - Rate limit headers in responses
 * - 429 status with Retry-After header when exceeded
 * - Per-user rate limiting based on JWT userId
 */

// Type declarations for Node.js globals
declare const console: any;
declare const process: any;

import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { AuthenticatedRequest } from './auth';

/**
 * Rate limiter configuration for authenticated users
 * 100 requests per minute per user
 */
export const userRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per window
  
  // Use userId from JWT as key
  keyGenerator: (req: Request): string => {
    const authReq = req as AuthenticatedRequest;
    
    // If user is authenticated, use their userId
    if (authReq.user?.userId) {
      return `user:${authReq.user.userId}`;
    }
    
    // Fallback to IP address for unauthenticated requests
    return req.ip || 'unknown';
  },

  // Custom handler for rate limit exceeded
  handler: (req: Request, res: Response): void => {
    const authReq = req as AuthenticatedRequest;
    const userId = authReq.user?.userId || 'anonymous';
    
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Rate limit exceeded', {
        userId,
        ip: req.ip,
        path: req.path,
      });
    }

    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded. Please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil(60), // seconds until reset
    });
  },

  // Add rate limit info to response headers
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers

  // Skip rate limiting for certain conditions
  skip: (req: Request): boolean => {
    // Skip rate limiting in test environment
    if (process.env.NODE_ENV === 'test') {
      return true;
    }
    
    // Skip for health check endpoints
    if (req.path === '/health' || req.path === '/api/health') {
      return true;
    }
    
    return false;
  },

  // Store rate limit data in memory (can be replaced with Redis for distributed systems)
  // For production with multiple instances, use rate-limit-redis
});

/**
 * Stricter rate limiter for expensive operations (e.g., LLM requests)
 * 20 requests per minute per user
 */
export const llmRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 requests per window
  
  keyGenerator: (req: Request): string => {
    const authReq = req as AuthenticatedRequest;
    
    if (authReq.user?.userId) {
      return `llm:${authReq.user.userId}`;
    }
    
    return `llm:${req.ip || 'unknown'}`;
  },

  handler: (req: Request, res: Response): void => {
    const authReq = req as AuthenticatedRequest;
    const userId = authReq.user?.userId || 'anonymous';
    
    if (process.env.NODE_ENV !== 'test') {
      console.warn('LLM rate limit exceeded', {
        userId,
        ip: req.ip,
        path: req.path,
      });
    }

    res.status(429).json({
      error: 'Too Many Requests',
      message: 'LLM request rate limit exceeded. Please slow down.',
      code: 'LLM_RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil(60),
    });
  },

  standardHeaders: true,
  legacyHeaders: false,

  skip: (_req: Request): boolean => {
    return process.env.NODE_ENV === 'test';
  },
});

/**
 * Global rate limiter for all requests (per IP)
 * 500 requests per minute per IP
 */
export const globalRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 500, // 500 requests per window
  
  keyGenerator: (req: Request): string => {
    return `global:${req.ip || 'unknown'}`;
  },

  handler: (req: Request, res: Response): void => {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Global rate limit exceeded', {
        ip: req.ip,
        path: req.path,
      });
    }

    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Too many requests from this IP. Please try again later.',
      code: 'GLOBAL_RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil(60),
    });
  },

  standardHeaders: true,
  legacyHeaders: false,

  skip: (_req: Request): boolean => {
    return process.env.NODE_ENV === 'test';
  },
});

/**
 * Rate limiter for authentication endpoints
 * 10 requests per minute per IP (stricter to prevent brute force)
 */
export const authRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per window
  
  keyGenerator: (req: Request): string => {
    return `auth:${req.ip || 'unknown'}`;
  },

  handler: (req: Request, res: Response): void => {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Auth rate limit exceeded', {
        ip: req.ip,
        path: req.path,
      });
    }

    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Too many authentication attempts. Please try again later.',
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil(60),
    });
  },

  standardHeaders: true,
  legacyHeaders: false,

  skip: (_req: Request): boolean => {
    return process.env.NODE_ENV === 'test';
  },
});

/**
 * Custom rate limiter factory for creating rate limiters with custom config
 * 
 * @param options - Rate limiter options
 * @returns Express rate limiter middleware
 */
export function createRateLimiter(options: {
  windowMs: number;
  max: number;
  keyPrefix: string;
  message?: string;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    
    keyGenerator: (req: Request): string => {
      const authReq = req as AuthenticatedRequest;
      
      if (authReq.user?.userId) {
        return `${options.keyPrefix}:${authReq.user.userId}`;
      }
      
      return `${options.keyPrefix}:${req.ip || 'unknown'}`;
    },

    handler: (req: Request, res: Response): void => {
      const authReq = req as AuthenticatedRequest;
      const userId = authReq.user?.userId || 'anonymous';
      
      if (process.env.NODE_ENV !== 'test') {
        console.warn(`Rate limit exceeded for ${options.keyPrefix}`, {
          userId,
          ip: req.ip,
          path: req.path,
        });
      }

      res.status(429).json({
        error: 'Too Many Requests',
        message: options.message || 'Rate limit exceeded. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: Math.ceil(options.windowMs / 1000),
      });
    },

    standardHeaders: true,
    legacyHeaders: false,

    skip: (_req: Request): boolean => {
      return process.env.NODE_ENV === 'test';
    },
  });
}
