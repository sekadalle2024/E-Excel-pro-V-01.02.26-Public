/**
 * RequestDeduplicator - Deduplicates identical in-flight requests
 * 
 * When multiple identical requests arrive simultaneously, only one is processed
 * and the result is shared with all waiting requests. This prevents redundant
 * LLM API calls and improves performance under load.
 * 
 * Features:
 * - In-memory request tracking with automatic cleanup
 * - Promise-based result sharing
 * - Configurable timeout for stale requests
 * - Request key generation using SHA-256 hashing
 */

import crypto from 'crypto';

interface PendingRequest<T> {
  promise: Promise<T>;
  timestamp: number;
  waiters: number;
}

export class RequestDeduplicator {
  private pendingRequests: Map<string, PendingRequest<any>>;
  private readonly STALE_REQUEST_TIMEOUT_MS = 30000; // 30 seconds
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.pendingRequests = new Map();
    this.startCleanupTimer();
  }

  /**
   * Deduplicate a request by key
   * If an identical request is in-flight, wait for its result
   * Otherwise, execute the request function
   * 
   * @param key - Unique identifier for the request
   * @param requestFn - Function that executes the actual request
   * @returns Promise<T> - Result of the request
   */
  public async deduplicate<T>(
    key: string,
    requestFn: () => Promise<T>
  ): Promise<T> {
    const requestKey = this.generateKey(key);

    // Check if identical request is already in-flight
    const existing = this.pendingRequests.get(requestKey);
    
    if (existing) {
      // Increment waiter count
      existing.waiters++;
      
      console.debug('Request deduplicated', {
        key: requestKey.slice(0, 16),
        waiters: existing.waiters,
      });

      try {
        // Wait for the existing request to complete
        return await existing.promise;
      } finally {
        // Decrement waiter count
        existing.waiters--;
      }
    }

    // No existing request, create new one
    const promise = this.executeRequest(requestFn);
    
    this.pendingRequests.set(requestKey, {
      promise,
      timestamp: Date.now(),
      waiters: 0,
    });

    try {
      const result = await promise;
      return result;
    } finally {
      // Clean up after request completes
      this.pendingRequests.delete(requestKey);
    }
  }

  /**
   * Execute the request with error handling
   */
  private async executeRequest<T>(requestFn: () => Promise<T>): Promise<T> {
    try {
      return await requestFn();
    } catch (error) {
      // Re-throw error so all waiters receive it
      throw error;
    }
  }

  /**
   * Generate a unique key for the request
   * @param input - Input string to hash
   * @returns string - SHA-256 hash
   */
  private generateKey(input: string): string {
    return crypto.createHash('sha256').update(input).digest('hex');
  }

  /**
   * Get statistics about pending requests
   */
  public getStats() {
    const stats = {
      pendingRequests: this.pendingRequests.size,
      totalWaiters: 0,
      oldestRequestAge: 0,
    };

    const now = Date.now();
    
    this.pendingRequests.forEach((request) => {
      stats.totalWaiters += request.waiters;
      const age = now - request.timestamp;
      if (age > stats.oldestRequestAge) {
        stats.oldestRequestAge = age;
      }
    });

    return stats;
  }

  /**
   * Start cleanup timer to remove stale requests
   */
  private startCleanupTimer(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleRequests();
    }, 10000); // Run every 10 seconds
  }

  /**
   * Remove stale requests that have been pending too long
   */
  private cleanupStaleRequests(): void {
    const now = Date.now();
    const staleKeys: string[] = [];

    this.pendingRequests.forEach((request, key) => {
      const age = now - request.timestamp;
      
      // Remove requests older than timeout with no waiters
      if (age > this.STALE_REQUEST_TIMEOUT_MS && request.waiters === 0) {
        staleKeys.push(key);
      }
    });

    if (staleKeys.length > 0) {
      staleKeys.forEach((key) => this.pendingRequests.delete(key));
      
      console.debug('Cleaned up stale requests', {
        count: staleKeys.length,
      });
    }
  }

  /**
   * Stop cleanup timer and clear all pending requests
   */
  public cleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    this.pendingRequests.clear();
  }

  /**
   * Clear all pending requests (useful for testing)
   */
  public clear(): void {
    this.pendingRequests.clear();
  }
}
