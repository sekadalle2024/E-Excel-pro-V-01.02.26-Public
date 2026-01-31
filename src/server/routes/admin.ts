/**
 * Admin Routes
 * 
 * Administrative endpoints for monitoring and management
 * Requires admin permissions
 */

import { Router, Request, Response } from 'express';
import { asyncHandler, authenticateJWT, requirePermissions, AuthenticatedRequest } from '../middleware';
import { LLMService } from '../services/LLMService';
import { CacheService } from '../services/CacheService';

const router = Router();

// Get API keys from environment
const GOOGLE_AI_KEYS = [
  process.env.GOOGLE_AI_KEY_1,
  process.env.GOOGLE_AI_KEY_2,
  process.env.GOOGLE_AI_KEY_3,
  process.env.GOOGLE_AI_KEY_4,
  process.env.GOOGLE_AI_KEY_5,
  process.env.GOOGLE_AI_KEY_6,
  process.env.GOOGLE_AI_KEY_7,
  process.env.GOOGLE_AI_KEY_8,
].filter((key): key is string => !!key);

// Initialize services
const llmService = new LLMService(GOOGLE_AI_KEYS);
const cacheService = new CacheService();

/**
 * GET /api/admin/key-pool-status
 * 
 * Get Google AI key pool status and usage metrics
 * Requires admin permission
 */
router.get(
  '/key-pool-status',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (_req: Request, res: Response) => {
    const authReq = _req as AuthenticatedRequest;

    const status = llmService.getKeyPoolStatus();

    // Calculate additional metrics
    const stats = status.stats;
    const summary = status.summary;
    const availableKeys = Object.values(stats).filter((k: any) => k.available).length;

    const response = {
      timestamp: new Date().toISOString(),
      keyPool: {
        totalKeys: summary.totalKeys,
        availableKeys,
        unavailableKeys: summary.totalKeys - availableKeys,
        theoreticalCapacity: summary.theoreticalCapacity,
        currentCapacity: summary.currentCapacity,
        utilizationPercent: Math.round(summary.utilizationPercentage * 100) / 100,
      },
      keys: stats,
      recommendations: generateRecommendations(stats, summary.utilizationPercentage),
      requestedBy: authReq.user?.userId,
    };

    res.json(response);
  })
);

/**
 * GET /api/admin/cache-stats
 * 
 * Get cache statistics and hit rates
 * Requires admin permission
 */
router.get(
  '/cache-stats',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (_req: Request, res: Response) => {
    const stats = await cacheService.getStats();

    res.json({
      timestamp: new Date().toISOString(),
      cache: stats,
    });
  })
);

/**
 * POST /api/admin/cache/clear
 * 
 * Clear cache (all or specific pattern)
 * Requires admin permission
 */
router.post(
  '/cache/clear',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (req: Request, res: Response) => {
    const { pattern } = req.body;

    let clearedCount = 0;

    if (pattern) {
      clearedCount = await cacheService.clearPattern(pattern);
    } else {
      await cacheService.clearAll();
      clearedCount = -1; // Indicates all cleared
    }

    res.json({
      success: true,
      message: pattern 
        ? `Cleared ${clearedCount} keys matching pattern: ${pattern}`
        : 'Cleared all cache',
      timestamp: new Date().toISOString(),
    });
  })
);

/**
 * GET /api/admin/metrics
 * 
 * Get system metrics and performance data
 * Requires admin permission
 */
router.get(
  '/metrics',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (_req: Request, res: Response) => {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    const metrics = {
      timestamp: new Date().toISOString(),
      process: {
        uptime: process.uptime(),
        pid: process.pid,
        nodeVersion: process.version,
        platform: process.platform,
      },
      memory: {
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal,
        rss: memoryUsage.rss,
        external: memoryUsage.external,
        arrayBuffers: memoryUsage.arrayBuffers,
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system,
      },
    };

    res.json(metrics);
  })
);

/**
 * Generate recommendations based on key pool status
 */
function generateRecommendations(stats: Record<string, any>, utilizationPercent: number): string[] {
  const recommendations: string[] = [];

  if (utilizationPercent < 30) {
    recommendations.push('Low utilization detected. Consider reducing key pool size to optimize costs.');
  } else if (utilizationPercent > 80) {
    recommendations.push('WARNING: High utilization detected. Consider adding more API keys to prevent service degradation.');
  } else if (utilizationPercent > 90) {
    recommendations.push('CRITICAL: Key pool near capacity. Add more keys immediately or expect service interruptions.');
  }

  const unavailableKeys = Object.values(stats).filter((k: any) => !k.available).length;
  if (unavailableKeys > 0) {
    recommendations.push(`${unavailableKeys} key(s) currently unavailable due to errors. Monitor for persistent failures.`);
  }

  const highErrorKeys = Object.entries(stats)
    .filter(([_, k]: [string, any]) => k.errorCount > 0)
    .map(([keyId, _]: [string, any]) => keyId);

  if (highErrorKeys.length > 0) {
    recommendations.push(`Keys with errors: ${highErrorKeys.join(', ')}. Investigate potential API issues.`);
  }

  if (recommendations.length === 0) {
    recommendations.push('System operating normally. No action required.');
  }

  return recommendations;
}

export default router;
