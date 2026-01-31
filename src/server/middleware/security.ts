/**
 * Security Middleware - Helmet configuration and CORS
 * 
 * Features:
 * - Content-Security-Policy headers for Office Add-in compatibility
 * - script-src, style-src, connect-src directives
 * - CORS configuration for frontend origin
 * - Additional security headers (HSTS, X-Frame-Options, etc.)
 */

// Type declarations for Node.js globals
declare const process: any;

import helmet from 'helmet';
import cors from 'cors';
import { Request, Response, NextFunction } from 'express';

/**
 * Get allowed origins based on environment
 */
function getAllowedOrigins(): string[] {
  const origins = [
    'https://localhost:3000', // Local development frontend
    'https://localhost:3001', // Local development backend
  ];

  // Add production origins from environment variable
  if (process.env.ALLOWED_ORIGINS) {
    const envOrigins = process.env.ALLOWED_ORIGINS.split(',').map((o: string) => o.trim());
    origins.push(...envOrigins);
  }

  // Add Office.js origins
  origins.push(
    'https://appsforoffice.microsoft.com',
    'https://excel.office.com',
    'https://excel.office365.com',
    'https://excel-ecs.office.com',
    'https://excel.officeapps.live.com'
  );

  return origins;
}

/**
 * Helmet security middleware configuration
 * Configured for Office Add-in compatibility
 */
export const helmetMiddleware = helmet({
  // Content Security Policy
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      
      // Allow scripts from self, Office.js, and inline scripts (required for Office Add-ins)
      scriptSrc: [
        "'self'",
        "'unsafe-inline'", // Required for Office.js initialization
        'https://appsforoffice.microsoft.com',
        'https://ajax.aspnetcdn.com',
        'https://cdn.jsdelivr.net',
      ],
      
      // Allow styles from self, Office.js, and inline styles
      styleSrc: [
        "'self'",
        "'unsafe-inline'", // Required for Fluent UI
        'https://static2.sharepointonline.com',
        'https://res.cdn.office.net',
        'https://cdn.jsdelivr.net',
      ],
      
      // Allow connections to backend API, WebSocket, and Google AI
      connectSrc: [
        "'self'",
        'https://localhost:3000',
        'https://localhost:3001',
        'wss://localhost:3000',
        'wss://localhost:3001',
        'https://generativelanguage.googleapis.com',
        'https://ai.google.dev',
        ...(process.env.ALLOWED_ORIGINS?.split(',').map((o: string) => o.trim()) || []),
      ],
      
      // Allow images from self, data URIs, and HTTPS
      imgSrc: ["'self'", 'data:', 'https:'],
      
      // Allow fonts from self and Office CDN
      fontSrc: [
        "'self'",
        'https://static2.sharepointonline.com',
        'https://res.cdn.office.net',
        'data:',
      ],
      
      // Prevent framing (except by Office)
      frameSrc: ["'none'"],
      
      // Allow objects from self only
      objectSrc: ["'none'"],
      
      // Restrict base URI
      baseUri: ["'self'"],
      
      // Restrict form actions
      formAction: ["'self'"],
      
      // Upgrade insecure requests in production
      ...(process.env.NODE_ENV === 'production' && {
        upgradeInsecureRequests: [],
      }),
    },
  },

  // HTTP Strict Transport Security (HSTS)
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },

  // Prevent MIME type sniffing
  noSniff: true,

  // Prevent clickjacking
  frameguard: {
    action: 'deny',
  },

  // Remove X-Powered-By header
  hidePoweredBy: true,

  // Referrer Policy
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin',
  },

  // Cross-Origin-Embedder-Policy
  crossOriginEmbedderPolicy: false, // Disabled for Office Add-in compatibility

  // Cross-Origin-Opener-Policy
  crossOriginOpenerPolicy: {
    policy: 'same-origin-allow-popups',
  },

  // Cross-Origin-Resource-Policy
  crossOriginResourcePolicy: {
    policy: 'cross-origin',
  },
});

/**
 * CORS middleware configuration
 * Allows requests from frontend and Office.js
 */
export const corsMiddleware = cors({
  origin: (origin, callback) => {
    const allowedOrigins = getAllowedOrigins();

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      callback(null, true);
      return;
    }

    // Check if origin is allowed
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      // In development, allow all origins
      if (process.env.NODE_ENV === 'development') {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },

  // Allow credentials (cookies, authorization headers)
  credentials: true,

  // Allowed methods
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],

  // Allowed headers
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-Session-Id',
    'X-Request-Id',
  ],

  // Exposed headers
  exposedHeaders: [
    'X-Request-Id',
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
  ],

  // Preflight cache duration (24 hours)
  maxAge: 86400,
});

/**
 * Additional security headers middleware
 */
export function additionalSecurityHeaders(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Add custom security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

  // Add request ID for tracing
  const requestId = req.headers['x-request-id'] || generateRequestId();
  res.setHeader('X-Request-Id', requestId as string);

  next();
}

/**
 * Generate unique request ID
 */
function generateRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Trust proxy middleware
 * Required when behind a reverse proxy (nginx, load balancer)
 */
export function trustProxyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  // Trust first proxy
  req.app.set('trust proxy', 1);
  next();
}

/**
 * Request sanitization middleware
 * Sanitize user input to prevent injection attacks
 */
export function sanitizeInput(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  // Sanitize query parameters
  if (req.query) {
    Object.keys(req.query).forEach((key) => {
      if (typeof req.query[key] === 'string') {
        req.query[key] = sanitizeString(req.query[key] as string);
      }
    });
  }

  // Sanitize body parameters
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }

  next();
}

/**
 * Sanitize string input
 */
function sanitizeString(input: string): string {
  // Remove null bytes
  let sanitized = input.replace(/\0/g, '');

  // Trim whitespace
  sanitized = sanitized.trim();

  // Limit length to prevent DoS
  const maxLength = 10000;
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  return sanitized;
}

/**
 * Recursively sanitize object properties
 */
function sanitizeObject(obj: any): void {
  Object.keys(obj).forEach((key) => {
    if (typeof obj[key] === 'string') {
      obj[key] = sanitizeString(obj[key]);
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  });
}

/**
 * Request size limiter middleware
 * Prevent DoS attacks with large payloads
 */
export function requestSizeLimiter(maxSizeKB: number = 1024) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    const maxSizeBytes = maxSizeKB * 1024;

    if (contentLength > maxSizeBytes) {
      res.status(413).json({
        error: 'Payload Too Large',
        message: `Request body exceeds maximum size of ${maxSizeKB}KB`,
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }

    next();
  };
}
