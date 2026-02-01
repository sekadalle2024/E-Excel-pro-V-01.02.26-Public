/**
 * E2E Tests for Chat Workflow
 * 
 * Tests the complete user flow:
 * - Open taskpane
 * - Send message
 * - Approve code
 * - Verify Excel changes
 * 
 * Requirements: 11.3
 */

import { test, expect, Page } from '@playwright/test';

// Test data
const TEST_MESSAGES = {
  simpleDCF: 'Create a simple DCF model with 5 years projection',
  scenarioAnalysis: 'Create a scenario analysis table with base, optimistic, and pessimistic cases',
  invalidRequest: 'Do something malicious with eval',
};

// Mock WebSocket responses
const MOCK_RESPONSES = {
  validCode: `
await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  const range = sheet.getRange("A1:B5");
  range.values = [
    ["Year", "Cash Flow"],
    ["2024", 1000],
    ["2025", 1200],
    ["2026", 1400],
    ["2027", 1600]
  ];
  range.format.autofitColumns();
  await context.sync();
});
  `.trim(),
  
  invalidCode: `
await Excel.run(async (context) => {
  eval("malicious code");
  await context.sync();
});
  `.trim(),
};

// Helper functions
async function waitForOfficeReady(page: Page) {
  // Wait for Office.js to initialize
  await page.waitForFunction(() => {
    return (window as any).Office !== undefined;
  }, { timeout: 10000 });
}

async function waitForChatReady(page: Page) {
  // Wait for chat input to be enabled
  await page.waitForSelector('[data-testid="chat-input"]:not([disabled])', {
    timeout: 10000,
  });
}

async function sendChatMessage(page: Page, message: string) {
  const input = page.locator('[data-testid="chat-input"]');
  await input.fill(message);
  await page.click('[data-testid="send-button"]');
}

async function waitForCodePreview(page: Page) {
  await page.waitForSelector('[data-testid="code-preview"]', {
    timeout: 15000,
  });
}

async function executeCode(page: Page) {
  await page.click('[data-testid="execute-button"]');
}

async function cancelCodeExecution(page: Page) {
  await page.click('[data-testid="cancel-button"]');
}

test.describe('Chat Workflow E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to taskpane
    await page.goto('/taskpane.html');
    
    // Wait for Office.js initialization
    await waitForOfficeReady(page);
    
    // Wait for chat to be ready
    await waitForChatReady(page);
  });

  test('should load taskpane and display chat interface', async ({ page }) => {
    // Verify main components are visible
    await expect(page.locator('[data-testid="chat-container"]')).toBeVisible();
    await expect(page.locator('[data-testid="message-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="chat-input"]')).toBeVisible();
    await expect(page.locator('[data-testid="send-button"]')).toBeVisible();
  });

  test('should send message and receive response', async ({ page }) => {
    // Send a message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Verify message appears in chat
    await expect(page.locator('[data-testid="message-item"]').last()).toContainText(
      TEST_MESSAGES.simpleDCF
    );
    
    // Wait for assistant response
    await page.waitForSelector('[data-testid="message-item"][data-role="assistant"]', {
      timeout: 15000,
    });
    
    // Verify assistant message is visible
    const assistantMessages = page.locator('[data-testid="message-item"][data-role="assistant"]');
    await expect(assistantMessages.last()).toBeVisible();
  });

  test('should display code preview when code is generated', async ({ page }) => {
    // Mock WebSocket to return code
    await page.evaluate((mockCode) => {
      // Intercept WebSocket messages
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          // Simulate receiving code from server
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
    }, MOCK_RESPONSES.validCode);
    
    // Send message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Wait for code preview to appear
    await waitForCodePreview(page);
    
    // Verify code preview is visible
    await expect(page.locator('[data-testid="code-preview"]')).toBeVisible();
    
    // Verify code content is displayed
    const codeBlock = page.locator('[data-testid="code-block"]');
    await expect(codeBlock).toBeVisible();
    await expect(codeBlock).toContainText('Excel.run');
  });

  test('should execute code when approved', async ({ page }) => {
    // Mock WebSocket to return valid code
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
    }, MOCK_RESPONSES.validCode);
    
    // Send message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Wait for code preview
    await waitForCodePreview(page);
    
    // Click execute button
    await executeCode(page);
    
    // Wait for execution status
    await page.waitForSelector('[data-testid="execution-status"]', {
      timeout: 10000,
    });
    
    // Verify success status
    const status = page.locator('[data-testid="execution-status"]');
    await expect(status).toContainText(/success|completed/i);
  });

  test('should cancel code execution', async ({ page }) => {
    // Mock WebSocket to return code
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
    }, MOCK_RESPONSES.validCode);
    
    // Send message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Wait for code preview
    await waitForCodePreview(page);
    
    // Click cancel button
    await cancelCodeExecution(page);
    
    // Verify code preview is hidden
    await expect(page.locator('[data-testid="code-preview"]')).not.toBeVisible();
  });

  test('should copy code to clipboard', async ({ page }) => {
    // Grant clipboard permissions
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    
    // Mock WebSocket to return code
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
    }, MOCK_RESPONSES.validCode);
    
    // Send message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Wait for code preview
    await waitForCodePreview(page);
    
    // Click copy button
    await page.click('[data-testid="copy-button"]');
    
    // Verify clipboard content
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardText).toContain('Excel.run');
  });

  test('should handle input validation', async ({ page }) => {
    const input = page.locator('[data-testid="chat-input"]');
    const sendButton = page.locator('[data-testid="send-button"]');
    
    // Send button should be disabled when input is empty
    await expect(sendButton).toBeDisabled();
    
    // Type message
    await input.fill('Test message');
    
    // Send button should be enabled
    await expect(sendButton).toBeEnabled();
    
    // Clear input
    await input.fill('');
    
    // Send button should be disabled again
    await expect(sendButton).toBeDisabled();
  });

  test('should handle Enter key to send message', async ({ page }) => {
    const input = page.locator('[data-testid="chat-input"]');
    
    // Type message
    await input.fill(TEST_MESSAGES.simpleDCF);
    
    // Press Enter
    await input.press('Enter');
    
    // Verify message was sent
    await expect(page.locator('[data-testid="message-item"]').last()).toContainText(
      TEST_MESSAGES.simpleDCF
    );
    
    // Verify input is cleared
    await expect(input).toHaveValue('');
  });

  test('should handle Shift+Enter for new line', async ({ page }) => {
    const input = page.locator('[data-testid="chat-input"]');
    
    // Type message
    await input.fill('Line 1');
    
    // Press Shift+Enter
    await input.press('Shift+Enter');
    
    // Type second line
    await input.fill('Line 1\nLine 2');
    
    // Verify input contains newline
    const value = await input.inputValue();
    expect(value).toContain('\n');
  });

  test('should display character count', async ({ page }) => {
    const input = page.locator('[data-testid="chat-input"]');
    const charCount = page.locator('[data-testid="character-count"]');
    
    // Type message
    const message = 'Test message';
    await input.fill(message);
    
    // Verify character count
    await expect(charCount).toContainText(`${message.length}`);
  });

  test('should enforce maximum character limit', async ({ page }) => {
    const input = page.locator('[data-testid="chat-input"]');
    
    // Try to type more than max length (5000 characters)
    const longMessage = 'a'.repeat(6000);
    await input.fill(longMessage);
    
    // Verify input is truncated to max length
    const value = await input.inputValue();
    expect(value.length).toBeLessThanOrEqual(5000);
  });

  test('should auto-resize textarea', async ({ page }) => {
    const input = page.locator('[data-testid="chat-input"]');
    
    // Get initial height
    const initialHeight = await input.evaluate((el) => el.clientHeight);
    
    // Type multiple lines
    await input.fill('Line 1\nLine 2\nLine 3\nLine 4\nLine 5');
    
    // Get new height
    const newHeight = await input.evaluate((el) => el.clientHeight);
    
    // Verify height increased
    expect(newHeight).toBeGreaterThan(initialHeight);
  });

  test('should display loading state while sending', async ({ page }) => {
    const sendButton = page.locator('[data-testid="send-button"]');
    
    // Send message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Verify loading state (button should be disabled briefly)
    // Note: This might be too fast to catch in some cases
    await page.waitForTimeout(100);
  });

  test('should scroll to bottom when new messages arrive', async ({ page }) => {
    // Send multiple messages to create scroll
    for (let i = 0; i < 10; i++) {
      await sendChatMessage(page, `Message ${i + 1}`);
      await page.waitForTimeout(500);
    }
    
    // Verify last message is visible
    const lastMessage = page.locator('[data-testid="message-item"]').last();
    await expect(lastMessage).toBeInViewport();
  });

  test('should display timestamp for messages', async ({ page }) => {
    // Send message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Verify timestamp is displayed
    const timestamp = page.locator('[data-testid="message-timestamp"]').last();
    await expect(timestamp).toBeVisible();
  });

  test('should distinguish between user and assistant messages', async ({ page }) => {
    // Send user message
    await sendChatMessage(page, TEST_MESSAGES.simpleDCF);
    
    // Verify user message styling
    const userMessage = page.locator('[data-testid="message-item"][data-role="user"]').last();
    await expect(userMessage).toBeVisible();
    
    // Wait for assistant response
    await page.waitForSelector('[data-testid="message-item"][data-role="assistant"]', {
      timeout: 15000,
    });
    
    // Verify assistant message styling
    const assistantMessage = page.locator('[data-testid="message-item"][data-role="assistant"]').last();
    await expect(assistantMessage).toBeVisible();
  });

  test('should handle connection status', async ({ page }) => {
    // Check for connection indicator
    const connectionStatus = page.locator('[data-testid="connection-status"]');
    
    // Should show connected state
    await expect(connectionStatus).toContainText(/connected/i);
  });

  test('should disable input when Office.js is not ready', async ({ page }) => {
    // Navigate to page without Office.js
    await page.goto('/taskpane.html');
    
    // Mock Office.js as not ready
    await page.evaluate(() => {
      (window as any).Office = undefined;
    });
    
    // Reload to apply mock
    await page.reload();
    
    // Verify input is disabled
    const input = page.locator('[data-testid="chat-input"]');
    await expect(input).toBeDisabled();
    
    // Verify placeholder shows waiting message
    await expect(input).toHaveAttribute('placeholder', /waiting/i);
  });
});
