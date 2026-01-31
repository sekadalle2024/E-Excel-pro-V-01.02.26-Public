/**
 * Authentication Middleware - JWT token validation
 * 
 * Features:
 * - Extract and verify JWT tokens from Authorization header
 * - Return 401 for missing tokens
 * - Return 403 for invalid tokens
 * - Attach decoded user to request object
 */

// Type declarations for Node.js globals
declare const console: any;
declare const process: any;

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

/**
 * JWT Payload interface
 */
export interface JWTPayload {
  userId: string;
  email: string;
  permissions: string[];
  iat: number;
  exp: number;
}

/**
 * Extended Request interface with user property
 */
export interface AuthenticatedRequest extends Request {
  user?: JWTPayload;
}

/**
 * Authentication middleware that validates JWT tokens
 * 
 * @param req - Express request object
 * @param res - Express response object
 * @param next - Express next function
 */
export function authenticateJWT(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'No authorization token provided',
        code: 'NO_TOKEN',
      });
      return;
    }

    // Check if header follows "Bearer <token>" format
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid authorization header format. Expected: Bearer <token>',
        code: 'INVALID_HEADER_FORMAT',
      });
      return;
    }

    const token = parts[1];

    // Get JWT secret from environment
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      console.error('JWT_SECRET environment variable is not set');
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Authentication configuration error',
        code: 'CONFIG_ERROR',
      });
      return;
    }

    // Verify token
    try {
      const decoded = jwt.verify(token, jwtSecret) as JWTPayload;

      // Attach user to request object
      req.user = decoded;

      if (process.env.NODE_ENV !== 'test') {
        console.debug('User authenticated', {
          userId: decoded.userId,
          email: decoded.email,
          permissions: decoded.permissions,
        });
      }

      next();
    } catch (jwtError: any) {
      // Handle specific JWT errors
      if (jwtError.name === 'TokenExpiredError') {
        res.status(403).json({
          error: 'Forbidden',
          message: 'Token has expired',
          code: 'TOKEN_EXPIRED',
          expiredAt: jwtError.expiredAt,
        });
        return;
      }

      if (jwtError.name === 'JsonWebTokenError') {
        res.status(403).json({
          error: 'Forbidden',
          message: 'Invalid token',
          code: 'INVALID_TOKEN',
        });
        return;
      }

      if (jwtError.name === 'NotBeforeError') {
        res.status(403).json({
          error: 'Forbidden',
          message: 'Token not yet valid',
          code: 'TOKEN_NOT_ACTIVE',
        });
        return;
      }

      // Generic JWT error
      console.error('JWT verification error:', jwtError);
      res.status(403).json({
        error: 'Forbidden',
        message: 'Token verification failed',
        code: 'VERIFICATION_FAILED',
      });
      return;
    }
  } catch (error: any) {
    console.error('Authentication middleware error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication error',
      code: 'AUTH_ERROR',
    });
  }
}

/**
 * Optional authentication middleware - doesn't fail if no token provided
 * Useful for endpoints that work with or without authentication
 * 
 * @param req - Express request object
 * @param res - Express response object
 * @param next - Express next function
 */
export function optionalAuthenticateJWT(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  // If no auth header, just continue without user
  if (!authHeader) {
    next();
    return;
  }

  // If auth header exists, validate it
  authenticateJWT(req, res, next);
}

/**
 * Middleware to check if user has specific permissions
 * Must be used after authenticateJWT middleware
 * 
 * @param requiredPermissions - Array of required permissions
 * @returns Express middleware function
 */
export function requirePermissions(requiredPermissions: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required',
        code: 'NO_USER',
      });
      return;
    }

    const userPermissions = req.user.permissions || [];
    const hasAllPermissions = requiredPermissions.every((permission) =>
      userPermissions.includes(permission)
    );

    if (!hasAllPermissions) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions',
        code: 'INSUFFICIENT_PERMISSIONS',
        required: requiredPermissions,
        current: userPermissions,
      });
      return;
    }

    next();
  };
}

/**
 * Generate a JWT token for a user (utility function for testing/development)
 * 
 * @param payload - User payload
 * @param expiresIn - Token expiration time (default: 24h)
 * @returns string - JWT token
 */
export function generateToken(
  payload: Omit<JWTPayload, 'iat' | 'exp'>,
  expiresIn: string = '24h'
): string {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  return jwt.sign(payload, jwtSecret, { expiresIn } as jwt.SignOptions);
}
