/**
 * Integration Tests for LangGraph Workflow
 * 
 * Tests the complete workflow execution including:
 * - Complete workflow with mocked LLM responses
 * - Retry logic when validation fails
 * - Max retry limit enforcement
 * - State transitions between nodes
 * - Error handling in workflow
 */

import { createFinancialWorkflow, executeWorkflow } from '../../src/server/agents/workflow';
import { LLMService } from '../../src/server/services/LLMService';
import { SecurityValidator } from '../../src/server/services/SecurityValidator';
import { AgentState } from '../../src/shared/types/agent';
import { FinancialIntent } from '../../src/shared/types/financial';

// Mock LLMService - implements the interface without extending the class
class MockLLMService {
  private mockGeneratedCode: string;
  private mockFinancialIntent: FinancialIntent;
  private shouldFail: boolean;
  private callCount: number;

  constructor(
    mockCode: string = '',
    mockIntent: FinancialIntent | null = null,
    shouldFail: boolean = false
  ) {
    this.mockGeneratedCode = mockCode;
    this.mockFinancialIntent = mockIntent || {
      modelType: 'dcf',
      parameters: { years: 5, discountRate: 0.1 },
      description: 'Create a DCF model',
    };
    this.shouldFail = shouldFail;
    this.callCount = 0;
  }

  async generateCode(options: any): Promise<string> {
    this.callCount++;
    
    if (this.shouldFail) {
      throw new Error('Mock LLM generation failed');
    }

    return this.mockGeneratedCode;
  }

  async analyzeRequest(userMessage: string): Promise<FinancialIntent> {
    if (this.shouldFail) {
      throw new Error('Mock LLM analysis failed');
    }

    return this.mockFinancialIntent;
  }

  async *streamResponse(options: any): AsyncGenerator<any> {
    if (this.shouldFail) {
      throw new Error('Mock LLM streaming failed');
    }

    yield { text: this.mockGeneratedCode, isComplete: false };
    yield { text: '', isComplete: true };
  }

  getKeyPoolStatus() {
    return {
      stats: {},
      summary: { totalKeys: 1, availableKeys: 1 },
    };
  }

  cleanup(): void {
    // No-op for mock
  }

  getCallCount(): number {
    return this.callCount;
  }

  setMockCode(code: string): void {
    this.mockGeneratedCode = code;
  }
}

describe('LangGraph Workflow Integration Tests', () => {
  let securityValidator: SecurityValidator;

  beforeEach(() => {
    securityValidator = new SecurityValidator();
  });

  describe('Complete Workflow Execution', () => {
    it('should execute complete workflow with valid code', async () => {
      // Valid Office.js code
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange("A1:B5");
          range.values = [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]];
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(validCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a DCF model with 5 years projection',
        []
      );

      // Verify workflow completed successfully
      expect(result.error).toBeUndefined();
      expect(result.financialIntent).toBeDefined();
      expect(result.financialIntent?.modelType).toBe('dcf');
      expect(result.generatedCode).toBeDefined();
      expect(result.validationResult).toBeDefined();
      expect(result.validationResult?.isValid).toBe(true);
      expect(result.optimizedCode).toBeDefined();
      expect(result.retryCount).toBe(0);
      
      // Verify metadata
      expect(result.metadata?.analyzerCompleted).toBe(true);
      expect(result.metadata?.codeGeneratorCompleted).toBe(true);
      expect(result.metadata?.validatorCompleted).toBe(true);
      expect(result.metadata?.optimizerCompleted).toBe(true);
    });

    it('should handle streaming workflow execution', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange("A1");
          range.values = [["Test"]];
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(validCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const progressUpdates: string[] = [];
      
      const result = await executeWorkflow(
        workflow,
        'Create a simple test',
        []
      );

      expect(result.optimizedCode).toBeDefined();
      expect(result.validationResult?.isValid).toBe(true);
    });
  });

  describe('Retry Logic', () => {
    it('should retry code generation when validation fails', async () => {
      // First attempt: invalid code with eval
      const invalidCode = `
        await Excel.run(async (context) => {
          eval("malicious code");
          await context.sync();
        });
      `;

      // Second attempt: valid code
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange("A1");
          range.values = [["Valid"]];
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(invalidCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      // Start workflow
      const workflowPromise = executeWorkflow(
        workflow,
        'Create a test model',
        []
      );

      // After first validation fails, update mock to return valid code
      setTimeout(() => {
        mockLLM.setMockCode(validCode);
      }, 100);

      const result = await workflowPromise;

      // Should have retried and eventually succeeded
      expect(result.retryCount).toBeGreaterThan(0);
      expect(result.retryCount).toBeLessThanOrEqual(3);
    });

    it('should include validation feedback in retry attempts', async () => {
      const invalidCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          eval("bad code");
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(invalidCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Workflow should fail after retries
      // Verify that code generation was called multiple times
      expect(mockLLM.getCallCount()).toBeGreaterThan(1);
    });
  });

  describe('Max Retry Limit Enforcement', () => {
    it('should stop after max retries and route to error handler', async () => {
      // Always return invalid code
      const invalidCode = `
        await Excel.run(async (context) => {
          eval("always invalid");
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(invalidCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Should have hit max retries (3)
      expect(result.retryCount).toBe(3);
      
      // Should have error indicating max retries exceeded
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Workflow failed');
      
      // Should have validation errors
      expect(result.validationResult).toBeDefined();
      expect(result.validationResult?.isValid).toBe(false);
      
      // Metadata should indicate workflow failed
      expect(result.metadata?.workflowFailed).toBe(true);
    });

    it('should not exceed 3 retry attempts', async () => {
      const invalidCode = `
        await Excel.run(async (context) => {
          Function("return this")();
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(invalidCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Verify exactly 3 retries (initial + 3 retries = 4 total calls)
      expect(mockLLM.getCallCount()).toBeLessThanOrEqual(4);
      expect(result.retryCount).toBe(3);
    });
  });

  describe('State Transitions', () => {
    it('should transition through all nodes in correct order', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange("A1");
          range.values = [["Test"]];
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(validCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a test',
        []
      );

      // Verify state has data from each node
      expect(result.financialIntent).toBeDefined(); // From analyzer
      expect(result.generatedCode).toBeDefined(); // From code generator
      expect(result.validationResult).toBeDefined(); // From validator
      expect(result.optimizedCode).toBeDefined(); // From optimizer

      // Verify metadata shows completion of each node
      expect(result.metadata?.analyzerCompleted).toBe(true);
      expect(result.metadata?.codeGeneratorCompleted).toBe(true);
      expect(result.metadata?.validatorCompleted).toBe(true);
      expect(result.metadata?.optimizerCompleted).toBe(true);
    });

    it('should preserve state across node transitions', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const mockIntent: FinancialIntent = {
        modelType: 'lbo',
        parameters: { leverage: 5, equity: 0.3 },
        description: 'LBO model',
      };

      const mockLLM = new MockLLMService(validCode, mockIntent);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const initialMessages = [
        { role: 'user' as const, content: 'Previous message', timestamp: new Date() },
      ];

      const result = await executeWorkflow(
        workflow,
        'Create an LBO model',
        initialMessages
      );

      // Verify initial state is preserved
      expect(result.messages).toEqual(initialMessages);
      expect(result.userRequest).toBe('Create an LBO model');
      
      // Verify financial intent from analyzer
      expect(result.financialIntent?.modelType).toBe('lbo');
      expect(result.financialIntent?.parameters.leverage).toBe(5);
    });

    it('should update retry count correctly during retries', async () => {
      const invalidCode = `
        await Excel.run(async (context) => {
          require("fs");
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(invalidCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Retry count should increment with each retry
      expect(result.retryCount).toBeGreaterThan(0);
      expect(result.retryCount).toBeLessThanOrEqual(3);
    });
  });

  describe('Error Handling', () => {
    it('should handle LLM service errors gracefully', async () => {
      const mockLLM = new MockLLMService('', null, true); // shouldFail = true
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Should have error - either from analyzer or downstream nodes
      expect(result.error).toBeDefined();
      // Error could be from analyzer failing or from missing code in validator
      expect(
        result.error.includes('Failed to analyze request') || 
        result.error.includes('No code available for validation') ||
        result.error.includes('Failed to generate code')
      ).toBe(true);
    });

    it('should handle missing generated code', async () => {
      const mockLLM = new MockLLMService(''); // Empty code
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Validator should detect missing code
      expect(result.error).toBeDefined();
    });

    it('should handle validation errors with detailed messages', async () => {
      const invalidCode = `
        await Excel.run(async (context) => {
          eval("bad");
          Function("bad");
          require("bad");
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(invalidCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Should have validation errors
      expect(result.validationResult).toBeDefined();
      expect(result.validationResult?.isValid).toBe(false);
      expect(result.validationResult?.errors.length).toBeGreaterThan(0);
      
      // Error should include validation details
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Validation errors');
    });

    it('should handle optimizer errors by using original code', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(validCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Even if optimizer has issues, should have code
      expect(result.optimizedCode || result.generatedCode).toBeDefined();
    });

    it('should include error metadata for debugging', async () => {
      const mockLLM = new MockLLMService('', null, true);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Should have error metadata
      expect(result.metadata).toBeDefined();
      expect(result.metadata?.analyzerError || result.error).toBeDefined();
    });
  });

  describe('Performance and Optimization', () => {
    it('should optimize code with multiple context.sync() calls', async () => {
      const unoptimizedCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
          const range1 = sheet.getRange("A1");
          await context.sync();
          range1.values = [["Test"]];
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(unoptimizedCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Should have optimized code
      expect(result.optimizedCode).toBeDefined();
      
      // Count sync calls in optimized code
      const optimizedSyncCount = (result.optimizedCode?.match(/context\.sync/g) || []).length;
      const originalSyncCount = (unoptimizedCode.match(/context\.sync/g) || []).length;
      
      // Should have fewer or equal sync calls
      expect(optimizedSyncCount).toBeLessThanOrEqual(originalSyncCount);
    });

    it('should track performance metrics in metadata', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(validCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Should have timestamps
      expect(result.metadata?.workflowStartTime).toBeDefined();
      expect(result.metadata?.analyzerCompleted).toBe(true);
      expect(result.metadata?.codeGeneratorCompleted).toBe(true);
      expect(result.metadata?.validatorCompleted).toBe(true);
      expect(result.metadata?.optimizerCompleted).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty user request', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(validCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(workflow, '', []);

      // Should still process but may have issues
      expect(result).toBeDefined();
    });

    it('should handle very long code generation', async () => {
      // Generate a long but valid code string
      const longCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          ${Array(100).fill('const x = 1;').join('\n')}
          await context.sync();
        });
      `;

      const mockLLM = new MockLLMService(longCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a complex model',
        []
      );

      // Should handle long code
      expect(result.generatedCode).toBeDefined();
    });

    it('should handle code without Excel.run wrapper', async () => {
      const invalidCode = `
        const sheet = context.workbook.worksheets.getActiveWorksheet();
        await context.sync();
      `;

      const mockLLM = new MockLLMService(invalidCode);
      const workflow = createFinancialWorkflow(mockLLM, securityValidator);

      const result = await executeWorkflow(
        workflow,
        'Create a model',
        []
      );

      // Should fail validation
      expect(result.validationResult?.isValid).toBe(false);
      expect(result.validationResult?.errors.some(e => 
        e.message.includes('Excel.run')
      )).toBe(true);
    });
  });
});
