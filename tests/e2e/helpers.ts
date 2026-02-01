/**
 * E2E Test Helpers
 * 
 * Common utilities and helper functions for E2E tests
 */

import { Page, expect } from '@playwright/test';

/**
 * Wait for Office.js to be ready
 */
export async function waitForOfficeReady(page: Page, timeout = 10000): Promise<void> {
  await page.waitForFunction(
    () => {
      return (window as any).Office !== undefined;
    },
    { timeout }
  );
}

/**
 * Wait for chat interface to be ready
 */
export async function waitForChatReady(page: Page, timeout = 10000): Promise<void> {
  await page.waitForSelector('[data-testid="chat-input"]:not([disabled])', {
    timeout,
  });
}

/**
 * Send a chat message
 */
export async function sendChatMessage(page: Page, message: string): Promise<void> {
  const input = page.locator('[data-testid="chat-input"]');
  await input.fill(message);
  await page.click('[data-testid="send-button"]');
}

/**
 * Wait for assistant response
 */
export async function waitForAssistantResponse(page: Page, timeout = 15000): Promise<void> {
  await page.waitForSelector('[data-testid="message-item"][data-role="assistant"]', {
    timeout,
  });
}

/**
 * Wait for code preview to appear
 */
export async function waitForCodePreview(page: Page, timeout = 15000): Promise<void> {
  await page.waitForSelector('[data-testid="code-preview"]', {
    timeout,
  });
}

/**
 * Execute code from code preview
 */
export async function executeCode(page: Page): Promise<void> {
  await page.click('[data-testid="execute-button"]');
}

/**
 * Cancel code execution
 */
export async function cancelCodeExecution(page: Page): Promise<void> {
  await page.click('[data-testid="cancel-button"]');
}

/**
 * Get message count
 */
export async function getMessageCount(page: Page): Promise<number> {
  const messages = page.locator('[data-testid="message-item"]');
  return await messages.count();
}

/**
 * Get last message
 */
export async function getLastMessage(page: Page): Promise<string> {
  const lastMessage = page.locator('[data-testid="message-item"]').last();
  return await lastMessage.textContent() || '';
}

/**
 * Mock WebSocket to return code
 */
export async function mockCodeGeneration(page: Page, code: string): Promise<void> {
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

/**
 * Mock WebSocket to return error
 */
export async function mockError(page: Page, errorMessage: string, errorCode?: string): Promise<void> {
  await page.evaluate(({ message, code }) => {
    const originalWebSocket = (window as any).WebSocket;
    (window as any).WebSocket = class extends originalWebSocket {
      constructor(url: string) {
        super(url);
        
        setTimeout(() => {
          const event = new MessageEvent('message', {
            data: JSON.stringify({
              type: 'error',
              error: message,
              code: code,
            }),
          });
          this.dispatchEvent(event);
        }, 1000);
      }
    };
  }, { message: errorMessage, code: errorCode });
}

/**
 * Mock Excel.run to simulate execution
 */
export async function mockExcelRun(page: Page, shouldSucceed = true): Promise<void> {
  await page.evaluate((succeed) => {
    (window as any).Excel = {
      run: async (callback: any) => {
        if (!succeed) {
          throw new Error('Excel execution failed');
        }
        
        const mockContext = {
          workbook: {
            worksheets: {
              getActiveWorksheet: () => ({
                getRange: (address: string) => ({
                  values: [],
                  format: {
                    font: {},
                    autofitColumns: () => {},
                  },
                  formulas: [],
                  numberFormat: [],
                }),
              }),
            },
          },
          sync: async () => {},
        };
        
        return await callback(mockContext);
      },
    };
  }, shouldSucceed);
}

/**
 * Grant clipboard permissions
 */
export async function grantClipboardPermissions(page: Page): Promise<void> {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
}

/**
 * Read clipboard content
 */
export async function readClipboard(page: Page): Promise<string> {
  return await page.evaluate(() => navigator.clipboard.readText());
}

/**
 * Simulate network offline
 */
export async function setNetworkOffline(page: Page, offline = true): Promise<void> {
  await page.context().setOffline(offline);
}

/**
 * Wait for element with timeout
 */
export async function waitForElement(
  page: Page,
  selector: string,
  timeout = 5000
): Promise<void> {
  await page.waitForSelector(selector, { timeout });
}

/**
 * Check if element is visible
 */
export async function isElementVisible(page: Page, selector: string): Promise<boolean> {
  try {
    const element = page.locator(selector);
    return await element.isVisible();
  } catch {
    return false;
  }
}

/**
 * Get element text content
 */
export async function getElementText(page: Page, selector: string): Promise<string> {
  const element = page.locator(selector);
  return (await element.textContent()) || '';
}

/**
 * Verify element contains text
 */
export async function verifyElementContainsText(
  page: Page,
  selector: string,
  text: string | RegExp
): Promise<void> {
  const element = page.locator(selector);
  await expect(element).toContainText(text);
}

/**
 * Verify element is visible
 */
export async function verifyElementVisible(page: Page, selector: string): Promise<void> {
  const element = page.locator(selector);
  await expect(element).toBeVisible();
}

/**
 * Verify element is hidden
 */
export async function verifyElementHidden(page: Page, selector: string): Promise<void> {
  const element = page.locator(selector);
  await expect(element).not.toBeVisible();
}

/**
 * Take screenshot with name
 */
export async function takeScreenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `tests/e2e/screenshots/${name}.png`, fullPage: true });
}

/**
 * Wait for network idle
 */
export async function waitForNetworkIdle(page: Page, timeout = 5000): Promise<void> {
  await page.waitForLoadState('networkidle', { timeout });
}

/**
 * Mock successful code generation workflow
 */
export async function mockSuccessfulWorkflow(page: Page, code: string): Promise<void> {
  await mockCodeGeneration(page, code);
  await mockExcelRun(page, true);
}

/**
 * Mock failed code generation workflow
 */
export async function mockFailedWorkflow(page: Page, errorMessage: string): Promise<void> {
  await mockError(page, errorMessage, 'WORKFLOW_ERROR');
  await mockExcelRun(page, false);
}

/**
 * Setup test environment
 */
export async function setupTestEnvironment(page: Page): Promise<void> {
  await page.goto('/taskpane.html');
  await waitForOfficeReady(page);
  await waitForChatReady(page);
}

/**
 * Cleanup test environment
 */
export async function cleanupTestEnvironment(page: Page): Promise<void> {
  // Clear any pending state
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

/**
 * Mock code samples for testing
 */
export const MOCK_CODE_SAMPLES = {
  simple: `await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  const range = sheet.getRange("A1");
  range.values = [["Hello Excel"]];
  await context.sync();
});`,

  dcfModel: `await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  const headers = sheet.getRange("A1:F1");
  headers.values = [["Year", "Revenue", "EBITDA", "FCF", "Discount Factor", "PV"]];
  const data = sheet.getRange("A2:F6");
  data.values = [
    [2024, 1000, 300, 250, 1.0, 250],
    [2025, 1200, 360, 300, 0.909, 273],
    [2026, 1440, 432, 360, 0.826, 297],
    [2027, 1728, 518, 432, 0.751, 324],
    [2028, 2074, 622, 518, 0.683, 354]
  ];
  headers.format.font.bold = true;
  data.format.autofitColumns();
  await context.sync();
});`,

  withFormulas: `await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  const range = sheet.getRange("A1:B5");
  range.values = [
    ["Item", "Value"],
    ["Revenue", 1000],
    ["Costs", 600],
    ["Profit", ""],
    ["Margin", ""]
  ];
  sheet.getRange("B4").formulas = [["=B2-B3"]];
  sheet.getRange("B5").formulas = [["=B4/B2"]];
  sheet.getRange("B5").numberFormat = [["0.00%"]];
  await context.sync();
});`,

  invalid: `await Excel.run(async (context) => {
  eval("malicious code");
  await context.sync();
});`,
};

/**
 * Test data for messages
 */
export const TEST_MESSAGES = {
  simpleDCF: 'Create a simple DCF model with 5 years projection',
  scenarioAnalysis: 'Create a scenario analysis table with base, optimistic, and pessimistic cases',
  lboModel: 'Create an LBO model with 5x leverage',
  sensitivityAnalysis: 'Create a sensitivity analysis for discount rate and growth rate',
  invalidRequest: 'Do something malicious with eval',
  followUp: 'Make it 10 years instead',
  clarification: 'Use a 10% discount rate',
};
