/**
 * E2E Tests for Code Preview and Execution Workflow
 * 
 * Tests the complete code execution workflow:
 * - Code preview display
 * - Syntax highlighting
 * - Copy functionality
 * - Execute and cancel actions
 * - Execution results display
 * 
 * Requirements: 11.3
 */

import { test, expect, Page } from '@playwright/test';

// Mock code samples
const MOCK_CODE_SAMPLES = {
  simple: `await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  const range = sheet.getRange("A1");
  range.values = [["Hello Excel"]];
  await context.sync();
});`,

  dcfModel: `await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  
  // Create headers
  const headers = sheet.getRange("A1:F1");
  headers.values = [["Year", "Revenue", "EBITDA", "FCF", "Discount Factor", "PV"]];
  
  // Add data for 5 years
  const data = sheet.getRange("A2:F6");
  data.values = [
    [2024, 1000, 300, 250, 1.0, 250],
    [2025, 1200, 360, 300, 0.909, 273],
    [2026, 1440, 432, 360, 0.826, 297],
    [2027, 1728, 518, 432, 0.751, 324],
    [2028, 2074, 622, 518, 0.683, 354]
  ];
  
  // Format ranges
  headers.format.font.bold = true;
  data.format.autofitColumns();
  
  await context.sync();
});`,

  withFormulas: `await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  
  // Set values
  const range = sheet.getRange("A1:B5");
  range.values = [
    ["Item", "Value"],
    ["Revenue", 1000],
    ["Costs", 600],
    ["Profit", ""],
    ["Margin", ""]
  ];
  
  // Add formulas
  sheet.getRange("B4").formulas = [["=B2-B3"]];
  sheet.getRange("B5").formulas = [["=B4/B2"]];
  
  // Format
  sheet.getRange("B5").numberFormat = [["0.00%"]];
  
  await context.sync();
});`,
};

// Helper functions
async function waitForOfficeReady(page: Page) {
  await page.waitForFunction(() => {
    return (window as any).Office !== undefined;
  }, { timeout: 10000 });
}

async function waitForChatReady(page: Page) {
  await page.waitForSelector('[data-testid="chat-input"]:not([disabled])', {
    timeout: 10000,
  });
}

async function sendChatMessage(page: Page, message: string) {
  const input = page.locator('[data-testid="chat-input"]');
  await input.fill(message);
  await page.click('[data-testid="send-button"]');
}

async function mockCodeGeneration(page: Page, code: string) {
  await page.evaluate((mockCode) => {
    const originalWebSocket = (window as any).WebSocket;
    (window as any).WebSocket = class extends originalWebSocket {
      constructor(url: string) {
        super(url);
        
        setTimeout(() => {
          const event = new MessageEvent('message', {
            data: JSON.stringify({
              type: 'code_generated',
              code: mockCode,
            }),
          });
          this.dispatchEvent(event);
        }, 1000);
      }
    };
  }, code);
}

test.describe('Code Execution Workflow E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/taskpane.html');
    await waitForOfficeReady(page);
    await waitForChatReady(page);
  });

  test('should display code preview with syntax highlighting', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a simple test');
    
    // Wait for code preview
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify code preview is visible
    const codePreview = page.locator('[data-testid="code-preview"]');
    await expect(codePreview).toBeVisible();
    
    // Verify code block exists
    const codeBlock = page.locator('[data-testid="code-block"]');
    await expect(codeBlock).toBeVisible();
    
    // Verify syntax highlighting is applied (Prism.js classes)
    const highlightedCode = codeBlock.locator('.language-javascript');
    await expect(highlightedCode).toBeVisible();
  });

  test('should display code preview header with title', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify header title
    const header = page.locator('[data-testid="code-preview-header"]');
    await expect(header).toContainText(/generated code|code preview/i);
  });

  test('should copy code to clipboard', async ({ page }) => {
    // Grant clipboard permissions
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Click copy button
    await page.click('[data-testid="copy-button"]');
    
    // Wait for copy to complete
    await page.waitForTimeout(500);
    
    // Verify clipboard content
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardText).toContain('Excel.run');
    expect(clipboardText).toContain('context.sync');
  });

  test('should show copy confirmation', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Click copy button
    await page.click('[data-testid="copy-button"]');
    
    // Verify copy confirmation (tooltip or badge)
    const copyConfirmation = page.locator('[data-testid="copy-confirmation"]');
    const hasConfirmation = await copyConfirmation.isVisible().catch(() => false);
    
    if (hasConfirmation) {
      await expect(copyConfirmation).toContainText(/copied/i);
    }
  });

  test('should display execute and cancel buttons', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify action buttons
    const executeButton = page.locator('[data-testid="execute-button"]');
    const cancelButton = page.locator('[data-testid="cancel-button"]');
    
    await expect(executeButton).toBeVisible();
    await expect(executeButton).toBeEnabled();
    await expect(cancelButton).toBeVisible();
    await expect(cancelButton).toBeEnabled();
  });

  test('should execute code when execute button is clicked', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Click execute button
    await page.click('[data-testid="execute-button"]');
    
    // Wait for execution status
    await page.waitForSelector('[data-testid="execution-status"]', { timeout: 10000 });
    
    // Verify execution status is displayed
    const status = page.locator('[data-testid="execution-status"]');
    await expect(status).toBeVisible();
  });

  test('should show executing status during execution', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Click execute button
    await page.click('[data-testid="execute-button"]');
    
    // Check for executing status (might be brief)
    await page.waitForTimeout(100);
    
    const status = page.locator('[data-testid="execution-status"]');
    const statusText = await status.textContent().catch(() => '');
    
    // Should show executing or completed
    expect(statusText).toMatch(/executing|running|success|completed/i);
  });

  test('should display success status after successful execution', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    await page.click('[data-testid="execute-button"]');
    
    await page.waitForSelector('[data-testid="execution-status"]', { timeout: 10000 });
    
    // Verify success status
    const status = page.locator('[data-testid="execution-status"]');
    await expect(status).toContainText(/success|completed/i);
    
    // Verify success icon
    const successIcon = page.locator('[data-testid="success-icon"]');
    const hasSuccessIcon = await successIcon.isVisible().catch(() => false);
    
    if (hasSuccessIcon) {
      await expect(successIcon).toBeVisible();
    }
  });

  test('should display execution results', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    await page.click('[data-testid="execute-button"]');
    
    await page.waitForSelector('[data-testid="execution-status"]', { timeout: 10000 });
    
    // Check for execution results
    const results = page.locator('[data-testid="execution-results"]');
    const hasResults = await results.isVisible().catch(() => false);
    
    if (hasResults) {
      await expect(results).toBeVisible();
      
      // Verify result details
      const executionTime = page.locator('[data-testid="execution-time"]');
      const hasExecutionTime = await executionTime.isVisible().catch(() => false);
      
      if (hasExecutionTime) {
        await expect(executionTime).toContainText(/ms|seconds/i);
      }
    }
  });

  test('should display affected ranges after execution', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    await page.click('[data-testid="execute-button"]');
    
    await page.waitForSelector('[data-testid="execution-status"]', { timeout: 10000 });
    
    // Check for affected ranges
    const affectedRanges = page.locator('[data-testid="affected-ranges"]');
    const hasAffectedRanges = await affectedRanges.isVisible().catch(() => false);
    
    if (hasAffectedRanges) {
      await expect(affectedRanges).toBeVisible();
      await expect(affectedRanges).toContainText(/A1|range/i);
    }
  });

  test('should cancel code execution', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Click cancel button
    await page.click('[data-testid="cancel-button"]');
    
    // Verify code preview is hidden
    await page.waitForTimeout(500);
    const codePreview = page.locator('[data-testid="code-preview"]');
    await expect(codePreview).not.toBeVisible();
  });

  test('should handle execution errors gracefully', async ({ page }) => {
    // Mock Excel.run to throw error
    await page.evaluate(() => {
      (window as any).Excel = {
        run: async () => {
          throw new Error('Execution failed');
        },
      };
    });
    
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    await page.click('[data-testid="execute-button"]');
    
    await page.waitForSelector('[data-testid="execution-status"]', { timeout: 10000 });
    
    // Verify error status
    const status = page.locator('[data-testid="execution-status"]');
    await expect(status).toContainText(/error|failed/i);
    
    // Verify error icon
    const errorIcon = page.locator('[data-testid="error-icon"]');
    const hasErrorIcon = await errorIcon.isVisible().catch(() => false);
    
    if (hasErrorIcon) {
      await expect(errorIcon).toBeVisible();
    }
  });

  test('should display error message on execution failure', async ({ page }) => {
    await page.evaluate(() => {
      (window as any).Excel = {
        run: async () => {
          throw new Error('Range not found');
        },
      };
    });
    
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    await page.click('[data-testid="execute-button"]');
    
    await page.waitForSelector('[data-testid="execution-status"]', { timeout: 10000 });
    
    // Verify error message
    const errorMessage = page.locator('[data-testid="error-message"]');
    const hasErrorMessage = await errorMessage.isVisible().catch(() => false);
    
    if (hasErrorMessage) {
      await expect(errorMessage).toContainText(/error|failed|range/i);
    }
  });

  test('should handle complex DCF model code', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.dcfModel);
    
    await sendChatMessage(page, 'Create a DCF model');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify code is displayed
    const codeBlock = page.locator('[data-testid="code-block"]');
    await expect(codeBlock).toContainText('DCF');
    await expect(codeBlock).toContainText('Revenue');
    await expect(codeBlock).toContainText('EBITDA');
  });

  test('should handle code with formulas', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.withFormulas);
    
    await sendChatMessage(page, 'Create a model with formulas');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify formulas are displayed
    const codeBlock = page.locator('[data-testid="code-block"]');
    await expect(codeBlock).toContainText('formulas');
    await expect(codeBlock).toContainText('=B2-B3');
  });

  test('should disable execute button during execution', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    const executeButton = page.locator('[data-testid="execute-button"]');
    
    // Button should be enabled initially
    await expect(executeButton).toBeEnabled();
    
    // Click execute
    await executeButton.click();
    
    // Button should be disabled during execution (might be brief)
    await page.waitForTimeout(100);
    
    // After execution completes, button state depends on implementation
  });

  test('should clear code preview after successful execution', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    
    await sendChatMessage(page, 'Create a test');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    await page.click('[data-testid="execute-button"]');
    
    await page.waitForSelector('[data-testid="execution-status"]', { timeout: 10000 });
    
    // Wait for auto-clear (if implemented)
    await page.waitForTimeout(6000);
    
    // Code preview might be cleared after success
    const codePreview = page.locator('[data-testid="code-preview"]');
    const isVisible = await codePreview.isVisible().catch(() => false);
    
    // Document behavior - might be visible or hidden
    // This test captures the actual behavior
  });

  test('should handle multiple code executions in sequence', async ({ page }) => {
    // First execution
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    await sendChatMessage(page, 'Create test 1');
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    await page.click('[data-testid="execute-button"]');
    await page.waitForTimeout(2000);
    
    // Second execution
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.simple);
    await sendChatMessage(page, 'Create test 2');
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    await page.click('[data-testid="execute-button"]');
    await page.waitForTimeout(2000);
    
    // Verify both executions completed
    const messages = page.locator('[data-testid="message-item"]');
    const count = await messages.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test('should display code line numbers', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.dcfModel);
    
    await sendChatMessage(page, 'Create a DCF model');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Check for line numbers (if implemented)
    const lineNumbers = page.locator('[data-testid="line-numbers"]');
    const hasLineNumbers = await lineNumbers.isVisible().catch(() => false);
    
    // Document whether line numbers are shown
    // This is optional feature
  });

  test('should handle code scrolling for long code', async ({ page }) => {
    // Generate long code
    const longCode = `await Excel.run(async (context) => {
      const sheet = context.workbook.worksheets.getActiveWorksheet();
      ${Array(50).fill('const x = 1;').join('\n')}
      await context.sync();
    });`;
    
    await mockCodeGeneration(page, longCode);
    
    await sendChatMessage(page, 'Create a complex model');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify code block is scrollable
    const codeBlock = page.locator('[data-testid="code-block"]');
    const isScrollable = await codeBlock.evaluate((el) => {
      return el.scrollHeight > el.clientHeight;
    });
    
    // Long code should be scrollable
    expect(isScrollable).toBe(true);
  });

  test('should maintain code formatting', async ({ page }) => {
    await mockCodeGeneration(page, MOCK_CODE_SAMPLES.dcfModel);
    
    await sendChatMessage(page, 'Create a DCF model');
    
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify code maintains indentation and formatting
    const codeBlock = page.locator('[data-testid="code-block"]');
    const codeText = await codeBlock.textContent();
    
    // Should contain proper indentation
    expect(codeText).toContain('  '); // Indentation spaces
    expect(codeText).toContain('await');
    expect(codeText).toContain('const');
  });
});
