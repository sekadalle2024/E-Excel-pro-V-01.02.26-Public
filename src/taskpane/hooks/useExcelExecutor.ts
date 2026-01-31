/**
 * useExcelExecutor Hook - React hook for executing Office.js code
 * 
 * This hook provides:
 * 1. REPLEngine instance management
 * 2. executeCode function wrapping ExcelExecutor.execute
 * 3. Loading state management during execution
 * 4. User-friendly error handling
 * 5. Execution history tracking
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { ExcelExecutor } from '../services/ExcelExecutor';
import { ExecutionResult } from '../../shared/types/excel';

export interface UseExcelExecutorReturn {
  executeCode: (code: string) => Promise<ExecutionResult>;
  isExecuting: boolean;
  lastResult: ExecutionResult | null;
  executionHistory: Array<ExecutionResult & { executionId: string; timestamp: Date }>;
  executionStats: {
    totalExecutions: number;
    successfulExecutions: number;
    failedExecutions: number;
    averageExecutionTime: number;
    successRate: number;
  };
  clearHistory: () => void;
  error: string | null;
}

/**
 * Hook for executing Office.js code with state management
 */
export function useExcelExecutor(): UseExcelExecutorReturn {
  const [isExecuting, setIsExecuting] = useState(false);
  const [lastResult, setLastResult] = useState<ExecutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [executionHistory, setExecutionHistory] = useState<
    Array<ExecutionResult & { executionId: string; timestamp: Date }>
  >([]);
  const [executionStats, setExecutionStats] = useState({
    totalExecutions: 0,
    successfulExecutions: 0,
    failedExecutions: 0,
    averageExecutionTime: 0,
    successRate: 0,
  });

  // Use ref to maintain single ExcelExecutor instance across renders
  const executorRef = useRef<ExcelExecutor | null>(null);

  // Initialize executor on mount
  useEffect(() => {
    if (!executorRef.current) {
      executorRef.current = new ExcelExecutor();
    }
  }, []);

  /**
   * Execute Office.js code with loading state and error handling
   */
  const executeCode = useCallback(async (code: string): Promise<ExecutionResult> => {
    if (!executorRef.current) {
      const errorResult: ExecutionResult = {
        success: false,
        error: 'ExcelExecutor not initialized',
        executionTime: 0,
        affectedRanges: [],
      };
      setError(errorResult.error!);
      setLastResult(errorResult);
      return errorResult;
    }

    // Clear previous error
    setError(null);
    setIsExecuting(true);

    try {
      // Validate code before execution
      const validation = executorRef.current.validateBeforeExecution(code);
      if (!validation.valid) {
        const errorResult: ExecutionResult = {
          success: false,
          error: validation.error || 'Code validation failed',
          executionTime: 0,
          affectedRanges: [],
        };
        setError(errorResult.error!);
        setLastResult(errorResult);
        setIsExecuting(false);
        return errorResult;
      }

      // Execute code
      const result = await executorRef.current.execute(code);

      // Update state with result
      setLastResult(result);

      // Update execution history
      const history = executorRef.current.getExecutionHistory();
      setExecutionHistory(history);

      // Update execution stats
      const stats = executorRef.current.getExecutionStats();
      setExecutionStats(stats);

      // Set error if execution failed
      if (!result.success && result.error) {
        setError(result.error);
      }

      return result;

    } catch (err: any) {
      // Handle unexpected errors
      const errorMessage = err.message || 'An unexpected error occurred during code execution';
      const errorResult: ExecutionResult = {
        success: false,
        error: errorMessage,
        executionTime: 0,
        affectedRanges: [],
      };

      setError(errorMessage);
      setLastResult(errorResult);

      return errorResult;

    } finally {
      setIsExecuting(false);
    }
  }, []);

  /**
   * Clear execution history
   */
  const clearHistory = useCallback(() => {
    if (executorRef.current) {
      executorRef.current.clearHistory();
      setExecutionHistory([]);
      setExecutionStats({
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0,
        averageExecutionTime: 0,
        successRate: 0,
      });
      setLastResult(null);
      setError(null);
    }
  }, []);

  return {
    executeCode,
    isExecuting,
    lastResult,
    executionHistory,
    executionStats,
    clearHistory,
    error,
  };
}
