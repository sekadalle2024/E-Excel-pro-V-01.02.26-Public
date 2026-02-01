/**
 * Health Check Routes
 * 
 * Provides health status and monitoring endpoints
 */

import { Router, Request, Response } from 'express';
import { asyncHandler, logger } from '../middleware/index.js';
import { SQLiteCacheService } from '../services/SQLiteCacheService.js';

const router = Router();
const cacheService = new SQLiteCacheService();

/**
 * GET /api/health
 * 
 * Basic health check endpoint
 * Returns service status and uptime
 */
router.get(
  '/health',
  asyncHandler(async (_req: Request, res: Response) => {
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();

    // Check SQLite cache connection
    let cacheStatus = 'unknown';
    try {
      await cacheService.ping();
      cacheStatus = 'connected';
    } catch (error) {
      cacheStatus = 'disconnected';
      logger.warn('Cache health check failed', { error });
    }

    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(uptime),
        formatted: formatUptime(uptime),
      },
      memory: {
        heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
        heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
        rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`,
      },
      services: {
        cache: cacheStatus,
      },
      version: process.env.npm_package_version || '1.0.0',
      nodeVersion: process.version,
    };

    // Return 503 if critical services are down
    if (cacheStatus === 'disconnected') {
      res.status(503).json({
        ...health,
        status: 'degraded',
      });
      return;
    }

    res.json(health);
  })
);

/**
 * GET /api/health/ready
 * 
 * Readiness probe for Kubernetes/container orchestration
 * Returns 200 if service is ready to accept traffic
 */
router.get(
  '/health/ready',
  asyncHandler(async (_req: Request, res: Response) => {
    // Check if all critical services are available
    let isReady = true;
    const checks: Record<string, boolean> = {};

    // Check Cache
    try {
      await cacheService.ping();
      checks.cache = true;
    } catch (error) {
      checks.cache = false;
      isReady = false;
    }

    if (isReady) {
      res.json({
        ready: true,
        checks,
        timestamp: new Date().toISOString(),
      });
    } else {
      res.status(503).json({
        ready: false,
        checks,
        timestamp: new Date().toISOString(),
      });
    }
  })
);

/**
 * GET /api/health/live
 * 
 * Liveness probe for Kubernetes/container orchestration
 * Returns 200 if service is alive (even if not ready)
 */
router.get('/health/live', (_req: Request, res: Response) => {
  res.json({
    alive: true,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Format uptime in human-readable format
 */
function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

  return parts.join(' ');
}

export default router;
