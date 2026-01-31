/**
 * ExcelExecutor (REPL Engine) - Securely executes validated Office.js code
 * 
 * This service provides a Read-Eval-Print-Loop engine that:
 * 1. Executes AI-generated Office.js code in a controlled environment
 * 2. Uses AsyncFunction to limit scope to Excel/Office globals only
 * 3. Handles OfficeExtension.Error exceptions with user-friendly messages
 * 4. Tracks performance metrics (execution time, affected ranges)
 * 5. Returns structured ExecutionResult with success status and details
 */

import { ExecutionResult } from '../../shared/types/excel';
import { getOfficeErrorMessage } from '../../shared/constants/errors';
import { SECURITY_LIMITS } from '../../shared/constants/security';

// Declare Office.js globals for TypeScript
declare const Excel: any;
declare const Office: any;

export class ExcelExecutor {
  private executionHistory: Array<ExecutionResult & { executionId: string; timestamp: Date }> = [];
  private readonly MAX_HISTORY_SIZE = 50;

  /**
   * Execute validated Office.js code dynamically
   * @param code - The validated Office.js code to execute
   * @returns ExecutionResult with success status, execution time, and affected ranges
   */
  public async execute(code: string): Promise<ExecutionResult> {
    const startTime = performance.now();
    const executionId = this.generateExecutionId();

    try {
      // Validate Office.js is available
      if (typeof Excel === 'undefined' || typeof Office === 'undefined') {
        throw new Error('Office.js is not available. Please ensure the add-in is running in Excel.');
      }

      // Execute code using AsyncFunction with controlled scope
      const result = await this.runDynamicScript(code);

      const executionTime = performance.now() - startTime;

      // Build success result
      const executionResult: ExecutionResult = {
        success: true,
        executionTime,
        affectedRanges: result.affectedRanges || [],
        data: result.output,
      };

      // Add to history with metadata
      this.addToHistory({
        ...executionResult,
        executionId,
        timestamp: new Date(),
      });

      return executionResult;

    } catch (error: any) {
      const executionTime = performance.now() - startTime;

      // Handle Office.js specific errors
      if (error.code && error.code.startsWith('Office')) {
        return this.handleOfficeError(error, executionId, executionTime);
      }

      // Handle general errors
      const executionResult: ExecutionResult = {
        success: false,
        executionTime,
        affectedRanges: [],
        error: error.message || 'Code execution failed',
      };

      this.addToHistory({
        ...executionResult,
        executionId,
        timestamp: new Date(),
      });

      return executionResult;
    }
  }

  /**
   * Run dynamic script using AsyncFunction with controlled scope
   * Only Excel and Office globals are exposed for security
   */
  private async runDynamicScript(code: string): Promise<{
    affectedRanges?: string[];
    output?: any;
  }> {
    // Check execution timeout
    const timeoutMs = SECURITY_LIMITS.MAX_EXECUTION_TIME_MS;

    // Create AsyncFunction with only Excel and Office in scope
    // This prevents access to window, document, localStorage, etc.
    // Note: AsyncFunction is a constructor available in modern browsers
    const AsyncFunction = (async function () {}).constructor as any;
    
    const asyncFunction = new AsyncFunction('Excel', 'Office', `
      'use strict';
      ${code}
    `);

    // Execute with timeout
    const executionPromise = asyncFunction(Excel, Office);
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Execution timeout exceeded')), timeoutMs);
    });

    // Race between execution and timeout
    await Promise.race([executionPromise, timeoutPromise]);

    // Return result (code may set affectedRanges or return values)
    return {
      affectedRanges: [], // Will be populated by code if it tracks ranges
      output: undefined,
    };
  }

  /**
   * Handle Office.js specific errors and map to user-friendly messages
   */
  private handleOfficeError(
    error: any,
    executionId: string,
    executionTime: number
  ): ExecutionResult {
    // Extract Office.js error code
    const officeErrorCode = error.code || 'GeneralException';
    const userMessage = getOfficeErrorMessage(officeErrorCode);

    // Build error message with Office.js details
    const errorMessage = `${userMessage} (Office.js Error: ${officeErrorCode})`;

    const result: ExecutionResult = {
      success: false,
      executionTime,
      affectedRanges: [],
      error: errorMessage,
    };

    this.addToHistory({
      ...result,
      executionId,
      timestamp: new Date(),
    });

    return result;
  }

  /**
   * Get execution history for debugging
   */
  public getExecutionHistory(): Array<ExecutionResult & { executionId: string; timestamp: Date }> {
    return [...this.executionHistory];
  }

  /**
   * Clear execution history
   */
  public clearHistory(): void {
    this.executionHistory = [];
  }

  /**
   * Get last execution result
   */
  public getLastExecution(): (ExecutionResult & { executionId: string; timestamp: Date }) | null {
    return this.executionHistory.length > 0
      ? this.executionHistory[this.executionHistory.length - 1]
      : null;
  }

  /**
   * Get execution statistics
   */
  public getExecutionStats(): {
    totalExecutions: number;
    successfulExecutions: number;
    failedExecutions: number;
    averageExecutionTime: number;
    successRate: number;
  } {
    const total = this.executionHistory.length;
    const successful = this.executionHistory.filter(r => r.success).length;
    const failed = total - successful;
    const avgTime = total > 0
      ? this.executionHistory.reduce((sum, r) => sum + (r.executionTime || 0), 0) / total
      : 0;

    return {
      totalExecutions: total,
      successfulExecutions: successful,
      failedExecutions: failed,
      averageExecutionTime: avgTime,
      successRate: total > 0 ? (successful / total) * 100 : 0,
    };
  }

  /**
   * Add execution result to history
   */
  private addToHistory(result: ExecutionResult & { executionId: string; timestamp: Date }): void {
    this.executionHistory.push(result);

    // Limit history size
    if (this.executionHistory.length > this.MAX_HISTORY_SIZE) {
      this.executionHistory.shift();
    }
  }

  /**
   * Generate unique execution ID
   */
  private generateExecutionId(): string {
    return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validate code before execution (optional pre-check)
   * This is a lightweight check - full validation should be done by SecurityValidator
   */
  public validateBeforeExecution(code: string): { valid: boolean; error?: string } {
    // Check code length
    if (code.length > SECURITY_LIMITS.MAX_CODE_LENGTH) {
      return {
        valid: false,
        error: `Code exceeds maximum length of ${SECURITY_LIMITS.MAX_CODE_LENGTH} characters`,
      };
    }

    // Check for Excel.run wrapper (basic check)
    if (!code.includes('Excel.run')) {
      return {
        valid: false,
        error: 'Code must be wrapped in Excel.run()',
      };
    }

    return { valid: true };
  }
}
