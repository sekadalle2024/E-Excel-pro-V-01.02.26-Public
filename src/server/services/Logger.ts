/**
 * Logger Service
 * 
 * Centralized logging service using Winston
 * Features:
 * - Structured logging with context (userId, requestId, timestamp)
 * - Multiple log levels (error, warn, info, debug)
 * - File and console transports
 * - Log rotation policy
 * - Performance tracking
 * 
 * Requirements: 8.3, 12.1, 12.2, 12.3, 12.4, 12.5
 */

import winston from 'winston';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';

// Ensure logs directory exists
const logsDir = join(process.cwd(), 'logs');
if (!existsSync(logsDir)) {
  mkdirSync(logsDir, { recursive: true });
}

/**
 * Log context interface for structured logging
 */
export interface LogContext {
  userId?: string;
  requestId?: string;
  sessionId?: string;
  operation?: string;
  duration?: number;
  metadata?: Record<string, any>;
  [key: string]: any; // Allow additional properties
}

/**
 * Performance metrics interface
 */
export interface PerformanceMetrics {
  operation: string;
  duration: number;
  timestamp: Date;
  context?: LogContext;
}

/**
 * Logger class with structured logging and performance tracking
 */
class Logger {
  private logger: winston.Logger;
  private performanceMetrics: PerformanceMetrics[] = [];
  private readonly MAX_METRICS_HISTORY = 1000;

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: { 
        service: 'ai-financial-modeler',
        environment: process.env.NODE_ENV || 'development'
      },
      transports: [
        // Console transport with colorization
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ level, message, timestamp, ...meta }) => {
              const metaStr = Object.keys(meta).length > 0 
                ? `\n${JSON.stringify(meta, null, 2)}` 
                : '';
              return `${timestamp} [${level}]: ${message}${metaStr}`;
            })
          ),
        }),
        
        // Error log file with rotation
        new winston.transports.File({
          filename: join(logsDir, 'error.log'),
          level: 'error',
          maxsize: 5242880, // 5MB
          maxFiles: 5,
          tailable: true,
        }),
        
        // Combined log file with rotation
        new winston.transports.File({
          filename: join(logsDir, 'combined.log'),
          maxsize: 10485760, // 10MB
          maxFiles: 10,
          tailable: true,
        }),
        
        // Performance log file
        new winston.transports.File({
          filename: join(logsDir, 'performance.log'),
          level: 'info',
          maxsize: 5242880, // 5MB
          maxFiles: 3,
          tailable: true,
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
          ),
        }),
      ],
    });

    // Handle uncaught exceptions and unhandled rejections
    this.logger.exceptions.handle(
      new winston.transports.File({ 
        filename: join(logsDir, 'exceptions.log'),
        maxsize: 5242880,
        maxFiles: 3,
      })
    );

    this.logger.rejections.handle(
      new winston.transports.File({ 
        filename: join(logsDir, 'rejections.log'),
        maxsize: 5242880,
        maxFiles: 3,
      })
    );
  }

  /**
   * Log error message with context
   */
  error(message: string, error?: Error, context?: LogContext): void {
    this.logger.error(message, {
      ...context,
      error: error ? {
        message: error.message,
        stack: error.stack,
        name: error.name,
      } : undefined,
    });
  }

  /**
   * Log warning message with context
   */
  warn(message: string, context?: LogContext): void {
    this.logger.warn(message, context);
  }

  /**
   * Log info message with context
   */
  info(message: string, context?: LogContext): void {
    this.logger.info(message, context);
  }

  /**
   * Log debug message with context
   */
  debug(message: string, context?: LogContext): void {
    this.logger.debug(message, context);
  }

  /**
   * Track performance metrics
   */
  trackPerformance(metrics: PerformanceMetrics): void {
    // Add to metrics history
    this.performanceMetrics.push(metrics);
    
    // Keep only recent metrics
    if (this.performanceMetrics.length > this.MAX_METRICS_HISTORY) {
      this.performanceMetrics.shift();
    }

    // Log performance metric
    this.logger.info('Performance metric', {
      operation: metrics.operation,
      duration: metrics.duration,
      timestamp: metrics.timestamp,
      ...metrics.context,
    });

    // Alert if performance degrades below targets
    this.checkPerformanceThresholds(metrics);
  }

  /**
   * Check performance thresholds and alert if exceeded
   */
  private checkPerformanceThresholds(metrics: PerformanceMetrics): void {
    const thresholds: Record<string, number> = {
      'langgraph_workflow': 2000, // 2s for LangGraph workflow
      'excel_execution': 500,     // 500ms for Excel execution
      'websocket_message': 100,   // 100ms for WebSocket message
      'llm_generation': 3000,     // 3s for LLM generation
      'cache_operation': 50,      // 50ms for cache operations
    };

    const threshold = thresholds[metrics.operation];
    if (threshold && metrics.duration > threshold) {
      this.warn(`Performance degradation detected for ${metrics.operation}`, {
        operation: metrics.operation,
        duration: metrics.duration,
        metadata: {
          threshold,
          exceedBy: metrics.duration - threshold,
          ...metrics.context,
        },
      });
    }
  }

  /**
   * Get performance statistics for an operation
   */
  getPerformanceStats(operation: string): {
    count: number;
    p50: number;
    p95: number;
    p99: number;
    avg: number;
    min: number;
    max: number;
  } | null {
    const operationMetrics = this.performanceMetrics
      .filter(m => m.operation === operation)
      .map(m => m.duration)
      .sort((a, b) => a - b);

    if (operationMetrics.length === 0) {
      return null;
    }

    const count = operationMetrics.length;
    const sum = operationMetrics.reduce((a, b) => a + b, 0);
    const avg = sum / count;

    return {
      count,
      p50: this.percentile(operationMetrics, 50),
      p95: this.percentile(operationMetrics, 95),
      p99: this.percentile(operationMetrics, 99),
      avg,
      min: operationMetrics[0],
      max: operationMetrics[operationMetrics.length - 1],
    };
  }

  /**
   * Calculate percentile from sorted array
   */
  private percentile(sortedArray: number[], percentile: number): number {
    const index = Math.ceil((percentile / 100) * sortedArray.length) - 1;
    return sortedArray[Math.max(0, index)];
  }

  /**
   * Get all performance metrics
   */
  getAllPerformanceStats(): Record<string, ReturnType<typeof this.getPerformanceStats>> {
    const operations = [...new Set(this.performanceMetrics.map(m => m.operation))];
    const stats: Record<string, ReturnType<typeof this.getPerformanceStats>> = {};

    for (const operation of operations) {
      stats[operation] = this.getPerformanceStats(operation);
    }

    return stats;
  }

  /**
   * Create a child logger with default context
   */
  child(defaultContext: LogContext): Logger {
    const childLogger = new Logger();
    const originalMethods = {
      error: childLogger.error.bind(childLogger),
      warn: childLogger.warn.bind(childLogger),
      info: childLogger.info.bind(childLogger),
      debug: childLogger.debug.bind(childLogger),
    };

    // Override methods to include default context
    childLogger.error = (message: string, error?: Error, context?: LogContext) => {
      originalMethods.error(message, error, { ...defaultContext, ...context });
    };

    childLogger.warn = (message: string, context?: LogContext) => {
      originalMethods.warn(message, { ...defaultContext, ...context });
    };

    childLogger.info = (message: string, context?: LogContext) => {
      originalMethods.info(message, { ...defaultContext, ...context });
    };

    childLogger.debug = (message: string, context?: LogContext) => {
      originalMethods.debug(message, { ...defaultContext, ...context });
    };

    return childLogger;
  }

  /**
   * Measure execution time of an async function
   */
  async measureAsync<T>(
    operation: string,
    fn: () => Promise<T>,
    context?: LogContext
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const result = await fn();
      const duration = Date.now() - startTime;
      
      this.trackPerformance({
        operation,
        duration,
        timestamp: new Date(),
        context,
      });
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.error(`Operation ${operation} failed`, error as Error, {
        ...context,
        duration,
      });
      
      throw error;
    }
  }

  /**
   * Measure execution time of a sync function
   */
  measure<T>(
    operation: string,
    fn: () => T,
    context?: LogContext
  ): T {
    const startTime = Date.now();
    
    try {
      const result = fn();
      const duration = Date.now() - startTime;
      
      this.trackPerformance({
        operation,
        duration,
        timestamp: new Date(),
        context,
      });
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.error(`Operation ${operation} failed`, error as Error, {
        ...context,
        duration,
      });
      
      throw error;
    }
  }

  /**
   * Clear performance metrics history
   */
  clearMetrics(): void {
    this.performanceMetrics = [];
  }

  /**
   * Disable logging (useful for tests)
   */
  disable(): void {
    this.logger.silent = true;
  }

  /**
   * Enable logging
   */
  enable(): void {
    this.logger.silent = false;
  }
}

// Export singleton instance
export const logger = new Logger();

// Export class for testing
export { Logger };
