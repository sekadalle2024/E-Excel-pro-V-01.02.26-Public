/**
 * Compression Middleware
 * 
 * Provides response compression for API responses to reduce bandwidth
 * and improve performance
 */

import compression from 'compression';
import { Request, Response } from 'express';

/**
 * Compression middleware with custom configuration
 * - Compresses responses larger than 1KB
 * - Uses gzip compression
 * - Skips compression for already compressed content types
 */
export const compressionMiddleware = compression({
  // Only compress responses larger than 1KB
  threshold: 1024,
  
  // Compression level (0-9, where 6 is default balance)
  level: 6,
  
  // Filter function to determine what to compress
  filter: (req: Request, res: Response) => {
    // Don't compress if client doesn't accept encoding
    if (req.headers['x-no-compression']) {
      return false;
    }

    // Don't compress Server-Sent Events (SSE)
    if (res.getHeader('Content-Type')?.toString().includes('text/event-stream')) {
      return false;
    }

    // Use compression's default filter for other cases
    return compression.filter(req, res);
  },
});

/**
 * Add compression-related headers to response
 */
export const compressionHeaders = (_req: Request, res: Response, next: Function) => {
  // Add Vary header to indicate response varies by Accept-Encoding
  res.setHeader('Vary', 'Accept-Encoding');
  next();
};
