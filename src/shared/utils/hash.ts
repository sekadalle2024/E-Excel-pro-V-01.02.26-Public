/**
 * Hashing utilities for caching
 */

import crypto from 'crypto';

/**
 * Generate SHA-256 hash of code for caching
 */
export function hashCode(code: string): string {
  return crypto
    .createHash('sha256')
    .update(code)
    .digest('hex');
}

/**
 * Generate hash of object for caching
 */
export function hashObject(obj: any): string {
  const str = JSON.stringify(obj, Object.keys(obj).sort());
  return crypto
    .createHash('sha256')
    .update(str)
    .digest('hex');
}

/**
 * Generate short hash (first 8 characters) for display
 */
export function shortHash(input: string): string {
  return hashCode(input).substring(0, 8);
}

/**
 * Generate UUID v4
 */
export function generateUUID(): string {
  return crypto.randomUUID();
}

/**
 * Generate cache key from multiple parts
 */
export function generateCacheKey(...parts: string[]): string {
  return parts.join(':');
}
