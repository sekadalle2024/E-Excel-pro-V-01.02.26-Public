/**
 * Unit tests for ExcelExecutor (REPL Engine)
 * Tests cover:
 * - Successful code execution with valid Office.js script
 * - Error handling for OfficeExtension.Error exceptions
 * - Performance monitoring and execution time tracking
 * - Security integration with SecurityValidator
 */

import { ExcelExecutor } from '../../src/taskpane/services/ExcelExecutor';
import { ExecutionResult } from '../../src/shared/types/excel';

// Mock Office.js globals
const mockExcel = {
  run: jest.fn(),
};

const mockOffice = {
  context: {
    document: {},
  },
};

// Setup global mocks
(global as any).Excel = mockExcel;
(global as any).Office = mockOffice;

describe('ExcelExecutor', () => {
  let executor: ExcelExecutor;

  beforeEach(() => {
    executor = new ExcelExecutor();
    jest.clearAllMocks();
    
    // Reset Excel.run mock to default successful behavior
    mockExcel.run.mockResolvedValue(undefined);
  });

  describe('Successful Code Execution', () => {
    it('should execute valid Office.js code successfully', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1:B2');
          range.values = [['Revenue', 1000], ['Expenses', 500]];
          await context.sync();
        });
      `;

      const result = await executor.execute(validCode);

      expect(result.success).toBe(true);
      expect(result.executionTime).toBeGreaterThan(0);
      expect(result.error).toBeUndefined();
    });

    it('should track execution time for successful operations', async () => {
      const code = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const result = await executor.execute(code);

      expect(result.success).toBe(true);
      expect(result.executionTime).toBeDefined();
      expect(typeof result.executionTime).toBe('number');
      expect(result.executionTime).toBeGreaterThanOrEqual(0);
    });

    it('should return affected ranges when provided', async () => {
      const code = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1:C10');
          range.values = [[1, 2, 3]];
          await context.sync();
        });
      `;

      const result = await executor.execute(code);

      expect(result.success).toBe(true);
      expect(result.affectedRanges).toBeDefined();
      expect(Array.isArray(result.affectedRanges)).toBe(true);
    });

    it('should execute code with formulas successfully', async () => {
      const code = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1:A5');
          range.formulas = [['=SUM(B1:B5)'], ['=AVERAGE(B1:B5)'], ['=MAX(B1:B5)'], ['=MIN(B1:B5)'], ['=COUNT(B1:B5)']];
          await context.sync();
        });
      `;

      const result = await executor.execute(code);

      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle Office.js errors gracefully', async () => {
      const errorCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('INVALID_RANGE');
          await context.sync();
        });
      `;

      // Mock an OfficeExtension.Error
      const officeError = new Error('Invalid range');
      (officeError as any).code = 'InvalidReference';
      
      // Mock AsyncFunction to throw the error
      const originalAsyncFunction = (async function () {}).constructor;
      (async function () {}).constructor = jest.fn().mockImplementation(() => {
        return jest.fn().mockRejectedValue(officeError);
      }) as any;

      const result = await executor.execute(errorCode);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Office.js Error');
      expect(result.executionTime).toBeGreaterThan(0);

      // Restore original
      (async function () {}).constructor = originalAsyncFunction;
    });

    it('should map OfficeExtension.Error codes to user-friendly messages', async () => {
      const code = `
        await Excel.run(async (context) => {
          throw new Error('Test error');
        });
      `;

      const officeError = new Error('Access denied');
      (officeError as any).code = 'AccessDenied';

      const originalAsyncFunction = (async function () {}).constructor;
      (async function () {}).constructor = jest.fn().mockImplementation(() => {
        return jest.fn().mockRejectedValue(officeError);
      }) as any;

      const result = await executor.execute(code);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Access denied');

      (async function () {}).constructor = originalAsyncFunction;
    });

    it('should handle general JavaScript errors', async () => {
      const errorCode = `
        await Excel.run(async (context) => {
          throw new Error('Custom error message');
        });
      `;

      const originalAsyncFunction = (async function () {}).constructor;
      (async function () {}).constructor = jest.fn().mockImplementation(() => {
        return jest.fn().mockRejectedValue(new Error('Custom error message'));
      }) as any;

      const result = await executor.execute(errorCode);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Custom error message');

      (async function () {}).constructor = originalAsyncFunction;
    });

    it('should handle missing Office.js gracefully', async () => {
      // Temporarily remove Office.js globals
      const originalExcel = (global as any).Excel;
      const originalOffice = (global as any).Office;
      
      delete (global as any).Excel;
      delete (global as any).Office;

      const code = `
        await Excel.run(async (context) => {
          await context.sync();
        });
      `;

      const result = await executor.execute(code);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Office.js is not available');

      // Restore globals
      (global as any).Excel = originalExcel;
      (global as any).Office = originalOffice;
    });

    it('should handle execution timeout', async () => {
      const longRunningCode = `
        await Excel.run(async (context) => {
          // Simulate long operation
          await new Promise(resolve => setTimeout(resolve, 35000));
          await context.sync();
        });
      `;

      const originalAsyncFunction = (async function () {}).constructor;
      (async function () {}).constructor = jest.fn().mockImplementation(() => {
        return jest.fn().mockImplementation(() => {
          return new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Execution timeout exceeded')), 100);
          });
        });
      }) as any;

      const result = await executor.execute(longRunningCode);

      expect(result.success).toBe(false);
      expect(result.error).toContain('timeout');

      (async function () {}).constructor = originalAsyncFunction;
    });
  });

  describe('Performance Monitoring', () => {
    it('should track execution time accurately', async () => {
      const code = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const startTime = performance.now();
      const result = await executor.execute(code);
      const endTime = performance.now();

      expect(result.executionTime).toBeDefined();
      expect(result.executionTime).toBeGreaterThanOrEqual(0);
      expect(result.executionTime).toBeLessThanOrEqual(endTime - startTime + 10); // Allow 10ms margin
    });

    it('should track execution time even on errors', async () => {
      const errorCode = `
        await Excel.run(async (context) => {
          throw new Error('Test error');
        });
      `;

      const originalAsyncFunction = (async function () {}).constructor;
      (async function () {}).constructor = jest.fn().mockImplementation(() => {
        return jest.fn().mockRejectedValue(new Error('Test error'));
      }) as any;

      const result = await executor.execute(errorCode);

      expect(result.success).toBe(false);
      expect(result.executionTime).toBeDefined();
      expect(result.executionTime).toBeGreaterThan(0);

      (async function () {}).constructor = originalAsyncFunction;
    });

    it('should maintain execution history', async () => {
      const code1 = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      await executor.execute(code1);
      await executor.execute(code1);

      const history = executor.getExecutionHistory();

      expect(history.length).toBe(2);
      expect(history[0].executionId).toBeDefined();
      expect(history[0].timestamp).toBeInstanceOf(Date);
    });

    it('should calculate execution statistics correctly', async () => {
      const successCode = `
        await Excel.run(async (context) => {
          await context.sync();
        });
      `;

      const errorCode = `
        await Excel.run(async (context) => {
          throw new Error('Test');
        });
      `;

      const originalAsyncFunction = (async function () {}).constructor;

      // Execute successful operations
      await executor.execute(successCode);
      await executor.execute(successCode);

      // Execute failed operation
      (async function () {}).constructor = jest.fn().mockImplementation(() => {
        return jest.fn().mockRejectedValue(new Error('Test'));
      }) as any;
      await executor.execute(errorCode);

      const stats = executor.getExecutionStats();

      expect(stats.totalExecutions).toBe(3);
      expect(stats.successfulExecutions).toBe(2);
      expect(stats.failedExecutions).toBe(1);
      expect(stats.successRate).toBeCloseTo(66.67, 1);
      expect(stats.averageExecutionTime).toBeGreaterThan(0);

      (async function () {}).constructor = originalAsyncFunction;
    });

    it('should limit history size to MAX_HISTORY_SIZE', async () => {
      const code = `
        await Excel.run(async (context) => {
          await context.sync();
        });
      `;

      // Execute more than MAX_HISTORY_SIZE (50) times
      for (let i = 0; i < 55; i++) {
        await executor.execute(code);
      }

      const history = executor.getExecutionHistory();

      expect(history.length).toBe(50);
    });

    it('should provide last execution result', async () => {
      const code = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      await executor.execute(code);
      const lastExecution = executor.getLastExecution();

      expect(lastExecution).not.toBeNull();
      expect(lastExecution?.success).toBe(true);
      expect(lastExecution?.executionId).toBeDefined();
      expect(lastExecution?.timestamp).toBeInstanceOf(Date);
    });

    it('should return null for last execution when history is empty', () => {
      const lastExecution = executor.getLastExecution();
      expect(lastExecution).toBeNull();
    });

    it('should clear execution history', async () => {
      const code = `
        await Excel.run(async (context) => {
          await context.sync();
        });
      `;

      await executor.execute(code);
      await executor.execute(code);

      expect(executor.getExecutionHistory().length).toBe(2);

      executor.clearHistory();

      expect(executor.getExecutionHistory().length).toBe(0);
      expect(executor.getLastExecution()).toBeNull();
    });
  });

  describe('Security Integration', () => {
    it('should validate code length before execution', () => {
      const longCode = 'Excel.run(async (context) => {\n' + 'a'.repeat(60000) + '\nawait context.sync();\n});';
      
      const validation = executor.validateBeforeExecution(longCode);

      expect(validation.valid).toBe(false);
      expect(validation.error).toContain('exceeds maximum length');
    });

    it('should validate Excel.run wrapper requirement', () => {
      const codeWithoutWrapper = `
        const sheet = context.workbook.worksheets.getActiveWorksheet();
        await context.sync();
      `;

      const validation = executor.validateBeforeExecution(codeWithoutWrapper);

      expect(validation.valid).toBe(false);
      expect(validation.error).toContain('Excel.run');
    });

    it('should accept valid code in pre-execution validation', () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const validation = executor.validateBeforeExecution(validCode);

      expect(validation.valid).toBe(true);
      expect(validation.error).toBeUndefined();
    });

    it('should execute code that passes validation', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1');
          range.values = [[100]];
          await context.sync();
        });
      `;

      const validation = executor.validateBeforeExecution(validCode);
      expect(validation.valid).toBe(true);

      const result = await executor.execute(validCode);
      expect(result.success).toBe(true);
    });
  });

  describe('Execution ID Generation', () => {
    it('should generate unique execution IDs', async () => {
      const code = `
        await Excel.run(async (context) => {
          await context.sync();
        });
      `;

      await executor.execute(code);
      await executor.execute(code);
      await executor.execute(code);

      const history = executor.getExecutionHistory();
      const ids = history.map(h => h.executionId);

      // Check all IDs are unique
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should include timestamp in execution ID', async () => {
      const code = `
        await Excel.run(async (context) => {
          await context.sync();
        });
      `;

      await executor.execute(code);
      const lastExecution = executor.getLastExecution();

      expect(lastExecution?.executionId).toMatch(/^exec_\d+_[a-z0-9]+$/);
    });
  });

  describe('Complex Scenarios', () => {
    it('should handle DCF model creation code', async () => {
      const dcfCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          
          const headers = sheet.getRange('A1:F1');
          headers.values = [['Year', 'Revenue', 'EBITDA', 'FCF', 'Discount Factor', 'PV']];
          headers.format.font.bold = true;
          
          const data = sheet.getRange('A2:F6');
          data.values = [
            [1, 1000, 300, 250, '=1/(1+0.1)^A2', '=D2*E2'],
            [2, 1100, 330, 275, '=1/(1+0.1)^A3', '=D3*E3'],
            [3, 1210, 363, 303, '=1/(1+0.1)^A4', '=D4*E4'],
            [4, 1331, 399, 333, '=1/(1+0.1)^A5', '=D5*E5'],
            [5, 1464, 439, 366, '=1/(1+0.1)^A6', '=D6*E6']
          ];
          
          const npvCell = sheet.getRange('F7');
          npvCell.values = [['=SUM(F2:F6)']];
          npvCell.format.font.bold = true;
          
          await context.sync();
        });
      `;

      const result = await executor.execute(dcfCode);

      expect(result.success).toBe(true);
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should handle multiple operations in sequence', async () => {
      const codes = [
        `await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1');
          range.values = [[100]];
          await context.sync();
        });`,
        `await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('B1');
          range.values = [[200]];
          await context.sync();
        });`,
        `await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('C1');
          range.formulas = [['=A1+B1']];
          await context.sync();
        });`,
      ];

      for (const code of codes) {
        const result = await executor.execute(code);
        expect(result.success).toBe(true);
      }

      const stats = executor.getExecutionStats();
      expect(stats.totalExecutions).toBe(3);
      expect(stats.successfulExecutions).toBe(3);
      expect(stats.successRate).toBe(100);
    });
  });
});
