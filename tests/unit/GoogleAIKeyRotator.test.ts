/**
 * Unit tests for GoogleAIKeyRotator
 * 
 * Tests cover:
 * - Round-robin key selection logic
 * - Rate limit enforcement (5 requests per minute per key)
 * - Automatic reset after 60 seconds
 * - Circuit breaker activation and recovery
 * - Exhaustion handling when all keys at capacity
 */

import { GoogleAIKeyRotator } from '../../src/server/services/GoogleAIKeyRotator';

describe('GoogleAIKeyRotator', () => {
  let rotator: GoogleAIKeyRotator;
  const testKeys = [
    'test-key-1',
    'test-key-2',
    'test-key-3',
  ];

  beforeEach(() => {
    rotator = new GoogleAIKeyRotator(testKeys);
  });

  afterEach(() => {
    rotator.stopResetTimer();
  });

  describe('Initialization', () => {
    it('should initialize with provided keys', () => {
      expect(rotator.getKeyCount()).toBe(3);
    });

    it('should throw error when initialized with empty array', () => {
      expect(() => new GoogleAIKeyRotator([])).toThrow('At least one API key must be provided');
    });

    it('should initialize all keys as available', () => {
      const stats = rotator.getUsageStats();
      Object.values(stats).forEach(stat => {
        expect(stat.available).toBe(true);
        expect(stat.requestCount).toBe(0);
        expect(stat.errorCount).toBe(0);
      });
    });
  });

  describe('Round-robin key selection', () => {
    it('should select keys in round-robin order', async () => {
      const key1 = await rotator.getNextKey();
      const key2 = await rotator.getNextKey();
      const key3 = await rotator.getNextKey();
      const key4 = await rotator.getNextKey();

      expect(key1).toBe(testKeys[0]);
      expect(key2).toBe(testKeys[1]);
      expect(key3).toBe(testKeys[2]);
      expect(key4).toBe(testKeys[0]); // Should wrap around
    });

    it('should continue round-robin after multiple cycles', async () => {
      const selectedKeys: string[] = [];
      
      for (let i = 0; i < 9; i++) {
        const key = await rotator.getNextKey();
        selectedKeys.push(key);
      }

      // Should have 3 complete cycles
      expect(selectedKeys[0]).toBe(testKeys[0]);
      expect(selectedKeys[3]).toBe(testKeys[0]);
      expect(selectedKeys[6]).toBe(testKeys[0]);
    });

    it('should skip unavailable keys in rotation', async () => {
      // Mark first key as failed 3 times to disable it
      rotator.markKeyFailed(testKeys[0]);
      rotator.markKeyFailed(testKeys[0]);
      rotator.markKeyFailed(testKeys[0]);

      const key1 = await rotator.getNextKey();
      const key2 = await rotator.getNextKey();
      const key3 = await rotator.getNextKey();

      // Should skip the disabled key
      expect(key1).toBe(testKeys[1]);
      expect(key2).toBe(testKeys[2]);
      expect(key3).toBe(testKeys[1]);
    });
  });

  describe('Rate limit enforcement', () => {
    it('should enforce 5 requests per minute per key', async () => {
      const key = testKeys[0];
      
      // Use the same key 5 times
      for (let i = 0; i < 5; i++) {
        await rotator.getNextKey();
      }

      const stats = rotator.getUsageStats();
      const keyStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      
      expect(keyStats?.requestCount).toBe(5);
      expect(keyStats?.quotaRemaining).toBe(0);
    });

    it('should move to next key when current key reaches limit', async () => {
      // Exhaust first key (5 requests)
      for (let i = 0; i < 5; i++) {
        await rotator.getNextKey();
      }

      // Next request should use second key
      const nextKey = await rotator.getNextKey();
      expect(nextKey).toBe(testKeys[1]);
    });

    it('should track request counts independently for each key', async () => {
      // Get 2 requests from each key
      for (let i = 0; i < 6; i++) {
        await rotator.getNextKey();
      }

      const stats = rotator.getUsageStats();
      const keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      const keyBStats = Object.values(stats).find(s => s.keyId === 'Key_B');
      const keyCStats = Object.values(stats).find(s => s.keyId === 'Key_C');

      expect(keyAStats?.requestCount).toBe(2);
      expect(keyBStats?.requestCount).toBe(2);
      expect(keyCStats?.requestCount).toBe(2);
    });

    it('should not exceed rate limit for any key', async () => {
      // Make 15 requests (5 per key)
      for (let i = 0; i < 15; i++) {
        await rotator.getNextKey();
      }

      const stats = rotator.getUsageStats();
      Object.values(stats).forEach(stat => {
        expect(stat.requestCount).toBeLessThanOrEqual(5);
      });
    });
  });

  describe('Automatic reset after 60 seconds', () => {
    it('should reset request count after 60 seconds', async () => {
      // Use a key
      await rotator.getNextKey();
      
      const statsBefore = rotator.getUsageStats();
      const keyABefore = Object.values(statsBefore).find(s => s.keyId === 'Key_A');
      expect(keyABefore?.requestCount).toBe(1);

      // Manually set lastResetTime to 61 seconds ago
      const key = testKeys[0];
      const metrics = (rotator as any).usageMetrics.get(key);
      metrics.lastResetTime = Date.now() - 61000;

      // Next request should trigger reset
      await rotator.getNextKey();

      const statsAfter = rotator.getUsageStats();
      const keyAAfter = Object.values(statsAfter).find(s => s.keyId === 'Key_A');
      
      // Should be reset to 1 (the new request)
      expect(keyAAfter?.requestCount).toBe(1);
    });

    it('should make exhausted key available again after reset', async () => {
      // Exhaust first key
      for (let i = 0; i < 5; i++) {
        await rotator.getNextKey();
      }

      const statsBefore = rotator.getUsageStats();
      const keyABefore = Object.values(statsBefore).find(s => s.keyId === 'Key_A');
      expect(keyABefore?.quotaRemaining).toBe(0);

      // Simulate time passing (61 seconds)
      const key = testKeys[0];
      const metrics = (rotator as any).usageMetrics.get(key);
      metrics.lastResetTime = Date.now() - 61000;

      // Should be able to use the key again
      const nextKey = await rotator.getNextKey();
      expect(nextKey).toBe(testKeys[0]);

      const statsAfter = rotator.getUsageStats();
      const keyAAfter = Object.values(statsAfter).find(s => s.keyId === 'Key_A');
      expect(keyAAfter?.requestCount).toBe(1);
      expect(keyAAfter?.quotaRemaining).toBe(4);
    });

    it('should reset multiple keys independently', async () => {
      // Use keys at different times
      await rotator.getNextKey(); // Key A
      await rotator.getNextKey(); // Key B
      
      // Simulate Key A being 61 seconds old
      const keyA = testKeys[0];
      const metricsA = (rotator as any).usageMetrics.get(keyA);
      metricsA.lastResetTime = Date.now() - 61000;

      // Key B is still fresh
      await rotator.getNextKey(); // Should use Key C
      await rotator.getNextKey(); // Should use Key A (reset)

      const stats = rotator.getUsageStats();
      const keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      const keyBStats = Object.values(stats).find(s => s.keyId === 'Key_B');

      expect(keyAStats?.requestCount).toBe(1); // Reset and used once
      expect(keyBStats?.requestCount).toBe(1); // Not reset
    });
  });

  describe('Circuit breaker activation and recovery', () => {
    it('should disable key after 3 errors', () => {
      const key = testKeys[0];
      
      rotator.markKeyFailed(key);
      rotator.markKeyFailed(key);
      
      let stats = rotator.getUsageStats();
      let keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      expect(keyAStats?.available).toBe(true);
      expect(keyAStats?.errorCount).toBe(2);

      // Third error should disable
      rotator.markKeyFailed(key);
      
      stats = rotator.getUsageStats();
      keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      expect(keyAStats?.available).toBe(false);
      expect(keyAStats?.errorCount).toBe(3);
    });

    it('should skip disabled keys during selection', async () => {
      // Disable first key
      rotator.markKeyFailed(testKeys[0]);
      rotator.markKeyFailed(testKeys[0]);
      rotator.markKeyFailed(testKeys[0]);

      // Should only use keys 2 and 3
      const key1 = await rotator.getNextKey();
      const key2 = await rotator.getNextKey();
      const key3 = await rotator.getNextKey();

      expect([testKeys[1], testKeys[2]]).toContain(key1);
      expect([testKeys[1], testKeys[2]]).toContain(key2);
      expect([testKeys[1], testKeys[2]]).toContain(key3);
      expect(key1).not.toBe(testKeys[0]);
    });

    it('should re-enable key after circuit breaker timeout', async () => {
      jest.useFakeTimers();
      
      const key = testKeys[0];
      
      // Disable the key
      rotator.markKeyFailed(key);
      rotator.markKeyFailed(key);
      rotator.markKeyFailed(key);

      let stats = rotator.getUsageStats();
      let keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      expect(keyAStats?.available).toBe(false);

      // Fast-forward 5 minutes (300000ms)
      jest.advanceTimersByTime(300000);

      stats = rotator.getUsageStats();
      keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      expect(keyAStats?.available).toBe(true);
      expect(keyAStats?.errorCount).toBe(0);

      jest.useRealTimers();
    });

    it('should not disable key with fewer than 3 errors', () => {
      const key = testKeys[0];
      
      rotator.markKeyFailed(key);
      rotator.markKeyFailed(key);

      const stats = rotator.getUsageStats();
      const keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      
      expect(keyAStats?.available).toBe(true);
      expect(keyAStats?.errorCount).toBe(2);
    });

    it('should handle marking unknown key as failed gracefully', () => {
      expect(() => rotator.markKeyFailed('unknown-key')).not.toThrow();
    });
  });

  describe('Exhaustion handling', () => {
    it('should throw error when all keys exhausted', async () => {
      // Exhaust all keys (5 requests each = 15 total)
      for (let i = 0; i < 15; i++) {
        await rotator.getNextKey();
      }

      // Next request should fail after timeout
      await expect(rotator.getNextKey()).rejects.toThrow('All API keys exhausted');
    }, 10000); // Increase timeout for this test

    it('should wait and retry when keys temporarily exhausted', async () => {
      jest.useFakeTimers();
      
      // Exhaust all keys
      for (let i = 0; i < 15; i++) {
        await rotator.getNextKey();
      }

      // Start a request that will wait
      const promise = rotator.getNextKey();

      // Simulate time passing to reset a key
      const key = testKeys[0];
      const metrics = (rotator as any).usageMetrics.get(key);
      metrics.lastResetTime = Date.now() - 61000;
      metrics.requestCount = 0;

      // Advance timers to trigger retry
      jest.advanceTimersByTime(200);

      const result = await promise;
      expect(result).toBe(testKeys[0]);

      jest.useRealTimers();
    });

    it('should report no available keys when all exhausted', async () => {
      // Exhaust all keys
      for (let i = 0; i < 15; i++) {
        await rotator.getNextKey();
      }

      expect(rotator.hasAvailableKeys()).toBe(false);
    });

    it('should handle single key exhaustion', async () => {
      const singleKeyRotator = new GoogleAIKeyRotator(['single-key']);
      
      // Use all 5 requests
      for (let i = 0; i < 5; i++) {
        await singleKeyRotator.getNextKey();
      }

      // Should fail on 6th request
      await expect(singleKeyRotator.getNextKey()).rejects.toThrow('All API keys exhausted');
      
      singleKeyRotator.stopResetTimer();
    }, 10000);
  });

  describe('Usage statistics', () => {
    it('should return accurate usage stats', async () => {
      await rotator.getNextKey();
      await rotator.getNextKey();

      const stats = rotator.getUsageStats();
      
      expect(Object.keys(stats).length).toBe(3);
      expect(stats['Key_A'].requestCount).toBe(1);
      expect(stats['Key_B'].requestCount).toBe(1);
      expect(stats['Key_C'].requestCount).toBe(0);
    });

    it('should return pool summary with correct metrics', async () => {
      // Use 5 requests
      for (let i = 0; i < 5; i++) {
        await rotator.getNextKey();
      }

      const summary = rotator.getPoolSummary();
      
      expect(summary.totalKeys).toBe(3);
      expect(summary.availableKeys).toBe(3);
      expect(summary.theoreticalCapacity).toBe(15); // 3 keys * 5 requests
      expect(summary.currentCapacity).toBe(10); // 15 - 5 used
      expect(summary.utilizationPercentage).toBeCloseTo(33.33, 1);
    });

    it('should update utilization percentage correctly', async () => {
      // Exhaust all keys
      for (let i = 0; i < 15; i++) {
        await rotator.getNextKey();
      }

      const summary = rotator.getPoolSummary();
      
      expect(summary.currentCapacity).toBe(0);
      expect(summary.utilizationPercentage).toBe(100);
    });

    it('should reflect disabled keys in available count', () => {
      // Disable one key
      rotator.markKeyFailed(testKeys[0]);
      rotator.markKeyFailed(testKeys[0]);
      rotator.markKeyFailed(testKeys[0]);

      const summary = rotator.getPoolSummary();
      
      expect(summary.availableKeys).toBe(2);
    });
  });

  describe('Reset functionality', () => {
    it('should reset specific key', async () => {
      // Use first key multiple times
      for (let i = 0; i < 3; i++) {
        await rotator.getNextKey();
      }

      rotator.resetKey(testKeys[0]);

      const stats = rotator.getUsageStats();
      const keyAStats = Object.values(stats).find(s => s.keyId === 'Key_A');
      
      expect(keyAStats?.requestCount).toBe(0);
      expect(keyAStats?.errorCount).toBe(0);
      expect(keyAStats?.available).toBe(true);
    });

    it('should reset all keys', async () => {
      // Use multiple keys
      for (let i = 0; i < 9; i++) {
        await rotator.getNextKey();
      }

      // Mark one as failed
      rotator.markKeyFailed(testKeys[0]);

      rotator.resetAllKeys();

      const stats = rotator.getUsageStats();
      Object.values(stats).forEach(stat => {
        expect(stat.requestCount).toBe(0);
        expect(stat.errorCount).toBe(0);
        expect(stat.available).toBe(true);
      });
    });
  });

  describe('Helper methods', () => {
    it('should return correct key count', () => {
      expect(rotator.getKeyCount()).toBe(3);
    });

    it('should correctly identify available keys', async () => {
      expect(rotator.hasAvailableKeys()).toBe(true);

      // Exhaust all keys
      for (let i = 0; i < 15; i++) {
        await rotator.getNextKey();
      }

      expect(rotator.hasAvailableKeys()).toBe(false);
    });

    it('should identify available keys after partial exhaustion', async () => {
      // Exhaust 2 out of 3 keys
      for (let i = 0; i < 10; i++) {
        await rotator.getNextKey();
      }

      expect(rotator.hasAvailableKeys()).toBe(true);
    });
  });
});
