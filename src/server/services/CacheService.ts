/**
 * CacheService - Redis-based caching for LLM responses, validation results, and sessions
 * 
 * Features:
 * - LLM response caching with 1-hour TTL
 * - Code validation result caching with 24-hour TTL
 * - Session cache with 30-minute TTL
 * - Automatic key generation using SHA-256 hashing
 */

// Type declarations for Node.js globals
declare const console: any;
declare const process: any;

import Redis from 'ioredis';
import crypto from 'crypto';

interface CacheOptions {
  ttl?: number; // Time to live in seconds
}

interface SessionData {
  userId: string;
  conversationId: string;
  context: any[];
  lastActivity: number;
}

export class CacheService {
  private redis: Redis;
  private readonly LLM_CACHE_TTL = 3600; // 1 hour
  private readonly VALIDATION_CACHE_TTL = 86400; // 24 hours
  private readonly SESSION_CACHE_TTL = 1800; // 30 minutes
  private readonly LLM_PREFIX = 'llm:';
  private readonly VALIDATION_PREFIX = 'validation:';
  private readonly SESSION_PREFIX = 'session:';

  constructor(redisUrlOrInstance?: string | Redis) {
    // Allow passing Redis instance directly for testing
    if (redisUrlOrInstance instanceof Redis) {
      this.redis = redisUrlOrInstance;
    } else {
      const url = redisUrlOrInstance || process.env.REDIS_URL || 'redis://localhost:6379';
      
      this.redis = new Redis(url, {
        retryStrategy: (times: number) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: false,
      });

      this.redis.on('error', (error) => {
        console.error('Redis connection error:', error);
      });

      this.redis.on('connect', () => {
        if (process.env.NODE_ENV !== 'test') {
          console.info('Redis connected successfully');
        }
      });
    }
  }

  /**
   * Get cached LLM response
   * @param prompt - The prompt used to generate the response
   * @returns Promise<string | null> - Cached response or null if not found
   */
  public async getCachedResponse(prompt: string): Promise<string | null> {
    try {
      const key = this.generateLLMKey(prompt);
      const cached = await this.redis.get(key);
      
      if (cached && process.env.NODE_ENV !== 'test') {
        console.debug('Cache hit for LLM response', { keyHash: key.slice(0, 16) });
      }
      
      return cached;
    } catch (error) {
      console.error('Error getting cached response:', error);
      return null;
    }
  }

  /**
   * Cache LLM response with 1-hour TTL
   * @param prompt - The prompt used to generate the response
   * @param response - The LLM response to cache
   * @param ttlOrOptions - TTL in seconds or cache options
   */
  public async cacheResponse(
    prompt: string,
    response: string,
    ttlOrOptions?: number | CacheOptions
  ): Promise<void> {
    try {
      const key = this.generateLLMKey(prompt);
      let ttl: number;
      
      if (typeof ttlOrOptions === 'number') {
        ttl = ttlOrOptions;
      } else {
        ttl = ttlOrOptions?.ttl || this.LLM_CACHE_TTL;
      }
      
      await this.redis.setex(key, ttl, response);
      
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Cached LLM response', { 
          keyHash: key.slice(0, 16),
          ttl,
          responseLength: response.length 
        });
      }
    } catch (error) {
      console.error('Error caching response:', error);
    }
  }

  /**
   * Get cached validation result
   * @param code - The code that was validated
   * @returns Promise<any | null> - Cached validation result or null
   */
  public async getCachedValidation(code: string): Promise<any | null> {
    try {
      const key = this.generateValidationKey(code);
      const cached = await this.redis.get(key);
      
      if (cached) {
        if (process.env.NODE_ENV !== 'test') {
          console.debug('Cache hit for validation result', { keyHash: key.slice(0, 16) });
        }
        return JSON.parse(cached);
      }
      
      return null;
    } catch (error) {
      console.error('Error getting cached validation:', error);
      return null;
    }
  }

  /**
   * Cache validation result with 24-hour TTL
   * @param code - The code that was validated
   * @param validationResult - The validation result to cache
   * @param options - Optional cache options
   */
  public async cacheValidation(
    code: string,
    validationResult: any,
    options?: CacheOptions
  ): Promise<void> {
    try {
      const key = this.generateValidationKey(code);
      const ttl = options?.ttl || this.VALIDATION_CACHE_TTL;
      
      await this.redis.setex(key, ttl, JSON.stringify(validationResult));
      
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Cached validation result', { 
          keyHash: key.slice(0, 16),
          ttl,
          isValid: validationResult.isValid 
        });
      }
    } catch (error) {
      console.error('Error caching validation:', error);
    }
  }

  /**
   * Get cached validation result by code hash
   * @param codeHash - The hash of the code
   * @returns Promise<any | null> - Cached validation result or null
   */
  public async getCachedValidationResult(codeHash: string): Promise<any | null> {
    try {
      const key = `${this.VALIDATION_PREFIX}${codeHash}`;
      const cached = await this.redis.get(key);
      
      if (cached) {
        if (process.env.NODE_ENV !== 'test') {
          console.debug('Cache hit for validation result by hash', { codeHash: codeHash.slice(0, 16) });
        }
        return JSON.parse(cached);
      }
      
      return null;
    } catch (error) {
      console.error('Error getting cached validation result:', error);
      return null;
    }
  }

  /**
   * Cache validation result by code hash
   * @param codeHash - The hash of the code
   * @param validationResult - The validation result to cache
   * @param options - Optional cache options
   */
  public async cacheValidationResult(
    codeHash: string,
    validationResult: any,
    options?: CacheOptions
  ): Promise<void> {
    try {
      const key = `${this.VALIDATION_PREFIX}${codeHash}`;
      const ttl = options?.ttl || this.VALIDATION_CACHE_TTL;
      
      await this.redis.setex(key, ttl, JSON.stringify(validationResult));
      
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Cached validation result by hash', { 
          codeHash: codeHash.slice(0, 16),
          ttl,
          isValid: validationResult.isValid 
        });
      }
    } catch (error) {
      console.error('Error caching validation result:', error);
    }
  }

  /**
   * Get cached session data
   * @param sessionId - The session identifier
   * @returns Promise<SessionData | null> - Cached session or null
   */
  public async getSession(sessionId: string): Promise<SessionData | null> {
    try {
      const key = this.generateSessionKey(sessionId);
      const cached = await this.redis.get(key);
      
      if (cached) {
        if (process.env.NODE_ENV !== 'test') {
          console.debug('Cache hit for session', { sessionId });
        }
        return JSON.parse(cached);
      }
      
      return null;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  }

  /**
   * Cache session data with 30-minute TTL
   * @param sessionId - The session identifier
   * @param sessionData - The session data to cache
   * @param options - Optional cache options
   */
  public async cacheSession(
    sessionId: string,
    sessionData: SessionData,
    options?: CacheOptions
  ): Promise<void> {
    try {
      const key = this.generateSessionKey(sessionId);
      const ttl = options?.ttl || this.SESSION_CACHE_TTL;
      
      // Update last activity timestamp
      sessionData.lastActivity = Date.now();
      
      await this.redis.setex(key, ttl, JSON.stringify(sessionData));
      
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Cached session', { 
          sessionId,
          ttl,
          userId: sessionData.userId 
        });
      }
    } catch (error) {
      console.error('Error caching session:', error);
    }
  }

  /**
   * Delete a session from cache
   * @param sessionId - The session identifier
   */
  public async deleteSession(sessionId: string): Promise<void> {
    try {
      const key = this.generateSessionKey(sessionId);
      await this.redis.del(key);
      
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Deleted session', { sessionId });
      }
    } catch (error) {
      console.error('Error deleting session:', error);
    }
  }

  /**
   * Clear all cached data (useful for testing)
   */
  public async clearAll(): Promise<void> {
    try {
      await this.redis.flushall();
      
      if (process.env.NODE_ENV !== 'test') {
        console.info('Cleared all cache data');
      }
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  /**
   * Get cache statistics
   * @returns Promise<any> - Cache statistics
   */
  public async getStats(): Promise<any> {
    try {
      const info = await this.redis.info('stats');
      const keyspace = await this.redis.info('keyspace');
      
      return {
        info,
        keyspace,
        connected: this.redis.status === 'ready',
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return null;
    }
  }

  /**
   * Generate cache key for LLM responses
   * @param prompt - The prompt to hash
   * @returns string - Cache key
   */
  private generateLLMKey(prompt: string): string {
    const hash = this.hashString(prompt);
    return `${this.LLM_PREFIX}${hash}`;
  }

  /**
   * Generate cache key for validation results
   * @param code - The code to hash
   * @returns string - Cache key
   */
  private generateValidationKey(code: string): string {
    const hash = this.hashString(code);
    return `${this.VALIDATION_PREFIX}${hash}`;
  }

  /**
   * Generate cache key for sessions
   * @param sessionId - The session ID
   * @returns string - Cache key
   */
  private generateSessionKey(sessionId: string): string {
    return `${this.SESSION_PREFIX}${sessionId}`;
  }

  /**
   * Hash a string using SHA-256
   * @param input - String to hash
   * @returns string - Hex hash
   */
  private hashString(input: string): string {
    return crypto.createHash('sha256').update(input).digest('hex');
  }

  /**
   * Close Redis connection
   */
  public async disconnect(): Promise<void> {
    try {
      await this.redis.quit();
      
      if (process.env.NODE_ENV !== 'test') {
        console.info('Redis disconnected');
      }
    } catch (error) {
      console.error('Error disconnecting from Redis:', error);
    }
  }

  /**
   * Check if Redis is connected
   * @returns boolean - Connection status
   */
  public isConnected(): boolean {
    return this.redis.status === 'ready';
  }

  /**
   * Ping Redis to check connection
   * @returns Promise<string> - PONG response
   */
  public async ping(): Promise<string> {
    try {
      return await this.redis.ping();
    } catch (error) {
      console.error('Error pinging Redis:', error);
      throw error;
    }
  }

  /**
   * Clear cache keys matching a pattern
   * @param pattern - Redis key pattern (e.g., 'llm:*', 'session:*')
   * @returns Promise<number> - Number of keys deleted
   */
  public async clearPattern(pattern: string): Promise<number> {
    try {
      const keys = await this.redis.keys(pattern);
      
      if (keys.length === 0) {
        return 0;
      }

      await this.redis.del(...keys);
      
      if (process.env.NODE_ENV !== 'test') {
        console.info(`Cleared ${keys.length} keys matching pattern: ${pattern}`);
      }
      
      return keys.length;
    } catch (error) {
      console.error('Error clearing pattern:', error);
      throw error;
    }
  }
}
