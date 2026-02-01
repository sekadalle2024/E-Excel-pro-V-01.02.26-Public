/**
 * Admin Routes
 * 
 * Administrative endpoints for monitoring and management
 * Requires admin permissions
 */

import { Router, Request, Response } from 'express';
import { asyncHandler, authenticateJWT, requirePermissions, AuthenticatedRequest } from '../middleware/index.js';
import { LLMService } from '../services/LLMService.js';
import { SQLiteCacheService } from '../services/SQLiteCacheService.js';
import { RequestDeduplicator } from '../services/RequestDeduplicator.js';
import { logger } from '../services/Logger.js';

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
  process.env.GOOGLE_AI_KEY_9,
  process.env.GOOGLE_AI_KEY_10,
  process.env.GOOGLE_AI_KEY_11,
].filter((key): key is string => !!key);

// Initialize services
const llmService = new LLMService(GOOGLE_AI_KEYS);
const cacheService = new SQLiteCacheService();
const requestDeduplicator = new RequestDeduplicator();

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
 * GET /api/admin/performance
 * 
 * Get performance statistics for all operations
 * Requires admin permission
 * 
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5
 */
router.get(
  '/performance',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (_req: Request, res: Response) => {
    const allStats = logger.getAllPerformanceStats();

    // Calculate performance health
    const performanceHealth = calculatePerformanceHealth(allStats);

    res.json({
      timestamp: new Date().toISOString(),
      operations: allStats,
      health: performanceHealth,
      thresholds: {
        langgraph_workflow: { target: 2000, unit: 'ms' },
        excel_execution: { target: 500, unit: 'ms' },
        websocket_message: { target: 100, unit: 'ms' },
        llm_generation: { target: 3000, unit: 'ms' },
        cache_operation: { target: 50, unit: 'ms' },
      },
    });
  })
);

/**
 * GET /api/admin/performance/:operation
 * 
 * Get performance statistics for a specific operation
 * Requires admin permission
 */
router.get(
  '/performance/:operation',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (req: Request, res: Response) => {
    const { operation } = req.params;
    const stats = logger.getPerformanceStats(operation);

    if (!stats) {
      res.status(404).json({
        error: 'Operation not found',
        message: `No performance data available for operation: ${operation}`,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    res.json({
      timestamp: new Date().toISOString(),
      operation,
      statistics: stats,
    });
  })
);

/**
 * POST /api/admin/performance/clear
 * 
 * Clear performance metrics history
 * Requires admin permission
 */
router.post(
  '/performance/clear',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (_req: Request, res: Response) => {
    logger.clearMetrics();

    res.json({
      success: true,
      message: 'Performance metrics cleared',
      timestamp: new Date().toISOString(),
    });
  })
);

/**
 * GET /api/admin/deduplication-stats
 * 
 * Get request deduplication statistics
 * Shows how many requests are being deduplicated
 * Requires admin permission
 */
router.get(
  '/deduplication-stats',
  authenticateJWT,
  requirePermissions(['admin']),
  asyncHandler(async (_req: Request, res: Response) => {
    const stats = requestDeduplicator.getStats();

    res.json({
      timestamp: new Date().toISOString(),
      deduplication: stats,
      efficiency: {
        savedRequests: stats.totalWaiters,
        description: stats.totalWaiters > 0 
          ? `${stats.totalWaiters} duplicate requests avoided`
          : 'No duplicate requests detected',
      },
    });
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

/**
 * Calculate performance health based on statistics
 */
function calculatePerformanceHealth(allStats: Record<string, any>): {
  status: 'healthy' | 'degraded' | 'critical';
  issues: string[];
  score: number;
} {
  const issues: string[] = [];
  let healthScore = 100;

  const thresholds: Record<string, number> = {
    langgraph_workflow: 2000,
    excel_execution: 500,
    websocket_message: 100,
    llm_generation: 3000,
    cache_operation: 50,
  };

  for (const [operation, stats] of Object.entries(allStats)) {
    if (!stats) continue;

    const threshold = thresholds[operation];
    if (!threshold) continue;

    const p95 = (stats as any).p95;
    const p99 = (stats as any).p99;

    // Check p95 performance
    if (p95 > threshold * 1.5) {
      issues.push(`${operation}: p95 latency (${p95}ms) exceeds threshold by 50%`);
      healthScore -= 15;
    } else if (p95 > threshold) {
      issues.push(`${operation}: p95 latency (${p95}ms) exceeds target (${threshold}ms)`);
      healthScore -= 10;
    }

    // Check p99 performance
    if (p99 > threshold * 2) {
      issues.push(`${operation}: p99 latency (${p99}ms) critically high`);
      healthScore -= 10;
    }
  }

  let status: 'healthy' | 'degraded' | 'critical';
  if (healthScore >= 80) {
    status = 'healthy';
  } else if (healthScore >= 50) {
    status = 'degraded';
  } else {
    status = 'critical';
  }

  return {
    status,
    issues,
    score: Math.max(0, healthScore),
  };
}

export default router;
