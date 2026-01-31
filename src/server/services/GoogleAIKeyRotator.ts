/**
 * GoogleAIKeyRotator - Manages API key rotation for Google AI Studio
 * 
 * This service implements a round-robin key rotation strategy to handle
 * Google AI Studio's rate limit of 5 requests per minute per API key.
 * 
 * Features:
 * - Round-robin key selection with rate limit awareness
 * - Automatic reset timer checking every 10 seconds
 * - Circuit breaker pattern (disable after 3 errors, re-enable after 5 minutes)
 * - Usage metrics tracking (requestCount, lastResetTime, isAvailable, errorCount)
 * - Sleep utility for waiting when all keys exhausted
 */

// Type declarations for Node.js globals
declare const process: any;
declare const console: any;
declare function setTimeout(callback: () => void, ms: number): any;
declare function setInterval(callback: () => void, ms: number): any;
declare function clearInterval(id: any): void;

interface KeyUsageMetrics {
  keyId: string;
  requestCount: number;
  lastResetTime: number;
  isAvailable: boolean;
  errorCount: number;
}

interface KeyPoolStats {
  keyId: string;
  requestCount: number;
  available: boolean;
  errorCount: number;
  quotaRemaining: number;
  lastResetTime: number;
}

export class GoogleAIKeyRotator {
  private keys: string[];
  private usageMetrics: Map<string, KeyUsageMetrics>;
  private currentIndex: number = 0;
  private readonly MAX_REQUESTS_PER_MINUTE = 5;
  private readonly RESET_INTERVAL_MS = 60000; // 1 minute
  private readonly ERROR_THRESHOLD = 3;
  private readonly CIRCUIT_BREAKER_TIMEOUT_MS = 300000; // 5 minutes
  private resetTimerInterval: any = null;

  constructor(keys: string[]) {
    if (!keys || keys.length === 0) {
      throw new Error('At least one API key must be provided');
    }

    this.keys = keys;
    this.usageMetrics = new Map();

    // Initialize metrics for each key
    keys.forEach((key, index) => {
      this.usageMetrics.set(key, {
        keyId: `Key_${String.fromCharCode(65 + index)}`, // A, B, C...
        requestCount: 0,
        lastResetTime: Date.now(),
        isAvailable: true,
        errorCount: 0,
      });
    });

    // Start background reset timer
    this.startResetTimer();
  }

  /**
   * Get next available API key using round-robin with rate limit awareness
   * @returns Promise<string> - The next available API key
   * @throws Error if all keys are exhausted after max wait time
   */
  public async getNextKey(): Promise<string> {
    const startTime = Date.now();
    const maxWaitTime = 5000; // 5 seconds max wait

    while (Date.now() - startTime < maxWaitTime) {
      // Try each key in rotation
      for (let i = 0; i < this.keys.length; i++) {
        const keyIndex = (this.currentIndex + i) % this.keys.length;
        const key = this.keys[keyIndex];
        const metrics = this.usageMetrics.get(key)!;

        // Reset counter if minute has passed
        if (Date.now() - metrics.lastResetTime >= this.RESET_INTERVAL_MS) {
          metrics.requestCount = 0;
          metrics.lastResetTime = Date.now();
          metrics.isAvailable = true;
        }

        // Check if key is available
        if (metrics.isAvailable && metrics.requestCount < this.MAX_REQUESTS_PER_MINUTE) {
          metrics.requestCount++;
          this.currentIndex = (keyIndex + 1) % this.keys.length;

          // Log key selection (in production, use proper logger)
          if (process.env.NODE_ENV !== 'test') {
            console.debug('Selected API key', {
              keyId: metrics.keyId,
              requestCount: metrics.requestCount,
              remainingQuota: this.MAX_REQUESTS_PER_MINUTE - metrics.requestCount,
            });
          }

          return key;
        }
      }

      // All keys exhausted, wait briefly and retry
      await this.sleep(200);
    }

    throw new Error('All API keys exhausted. Please try again later.');
  }

  /**
   * Mark key as failed (for circuit breaker pattern)
   * Disables key after ERROR_THRESHOLD failures, re-enables after CIRCUIT_BREAKER_TIMEOUT_MS
   * @param key - The API key that failed
   */
  public markKeyFailed(key: string): void {
    const metrics = this.usageMetrics.get(key);
    if (!metrics) {
      console.warn('Attempted to mark unknown key as failed');
      return;
    }

    metrics.errorCount++;

    // Disable key if too many errors
    if (metrics.errorCount >= this.ERROR_THRESHOLD) {
      metrics.isAvailable = false;

      if (process.env.NODE_ENV !== 'test') {
        console.warn('API key disabled due to errors', {
          keyId: metrics.keyId,
          errorCount: metrics.errorCount,
        });
      }

      // Re-enable after circuit breaker timeout
      setTimeout(() => {
        metrics.isAvailable = true;
        metrics.errorCount = 0;

        if (process.env.NODE_ENV !== 'test') {
          console.info('API key re-enabled', { keyId: metrics.keyId });
        }
      }, this.CIRCUIT_BREAKER_TIMEOUT_MS);
    }
  }

  /**
   * Get current usage statistics for all keys
   * @returns Record<string, KeyPoolStats> - Usage stats for each key
   */
  public getUsageStats(): Record<string, KeyPoolStats> {
    const stats: Record<string, KeyPoolStats> = {};

    this.usageMetrics.forEach((metrics) => {
      stats[metrics.keyId] = {
        keyId: metrics.keyId,
        requestCount: metrics.requestCount,
        available: metrics.isAvailable,
        errorCount: metrics.errorCount,
        quotaRemaining: this.MAX_REQUESTS_PER_MINUTE - metrics.requestCount,
        lastResetTime: metrics.lastResetTime,
      };
    });

    return stats;
  }

  /**
   * Get summary statistics for the entire key pool
   * @returns Object with total keys, available keys, and total capacity
   */
  public getPoolSummary(): {
    totalKeys: number;
    availableKeys: number;
    theoreticalCapacity: number;
    currentCapacity: number;
    utilizationPercentage: number;
  } {
    const availableKeys = Array.from(this.usageMetrics.values()).filter(
      (m) => m.isAvailable
    ).length;

    const currentCapacity = Array.from(this.usageMetrics.values())
      .filter((m) => m.isAvailable)
      .reduce((sum, m) => sum + (this.MAX_REQUESTS_PER_MINUTE - m.requestCount), 0);

    const theoreticalCapacity = this.keys.length * this.MAX_REQUESTS_PER_MINUTE;
    const utilizationPercentage =
      theoreticalCapacity > 0
        ? ((theoreticalCapacity - currentCapacity) / theoreticalCapacity) * 100
        : 0;

    return {
      totalKeys: this.keys.length,
      availableKeys,
      theoreticalCapacity,
      currentCapacity,
      utilizationPercentage,
    };
  }

  /**
   * Reset a specific key's usage metrics (useful for testing)
   * @param key - The API key to reset
   */
  public resetKey(key: string): void {
    const metrics = this.usageMetrics.get(key);
    if (metrics) {
      metrics.requestCount = 0;
      metrics.lastResetTime = Date.now();
      metrics.errorCount = 0;
      metrics.isAvailable = true;
    }
  }

  /**
   * Reset all keys' usage metrics
   */
  public resetAllKeys(): void {
    this.usageMetrics.forEach((metrics) => {
      metrics.requestCount = 0;
      metrics.lastResetTime = Date.now();
      metrics.errorCount = 0;
      metrics.isAvailable = true;
    });
  }

  /**
   * Start background timer to reset key counters
   * Checks every 10 seconds if any key needs reset
   */
  private startResetTimer(): void {
    this.resetTimerInterval = setInterval(() => {
      this.usageMetrics.forEach((metrics) => {
        if (Date.now() - metrics.lastResetTime >= this.RESET_INTERVAL_MS) {
          metrics.requestCount = 0;
          metrics.lastResetTime = Date.now();
        }
      });
    }, 10000); // Check every 10 seconds
  }

  /**
   * Stop the background reset timer (useful for cleanup)
   */
  public stopResetTimer(): void {
    if (this.resetTimerInterval) {
      clearInterval(this.resetTimerInterval);
      this.resetTimerInterval = null;
    }
  }

  /**
   * Sleep utility for waiting when all keys exhausted
   * @param ms - Milliseconds to sleep
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get the total number of keys in the pool
   */
  public getKeyCount(): number {
    return this.keys.length;
  }

  /**
   * Check if any keys are currently available
   */
  public hasAvailableKeys(): boolean {
    return Array.from(this.usageMetrics.values()).some(
      (m) => m.isAvailable && m.requestCount < this.MAX_REQUESTS_PER_MINUTE
    );
  }
}
