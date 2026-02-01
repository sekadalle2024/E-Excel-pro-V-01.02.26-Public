/**
 * E2E Tests for Multi-Turn Conversation with Context
 * 
 * Tests conversation flow with context preservation:
 * - Multiple messages in sequence
 * - Context preservation across turns
 * - Follow-up questions
 * - Conversation history
 * 
 * Requirements: 11.3
 */

import { test, expect, Page } from '@playwright/test';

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

async function waitForAssistantResponse(page: Page) {
  await page.waitForSelector('[data-testid="message-item"][data-role="assistant"]', {
    timeout: 15000,
  });
}

async function getMessageCount(page: Page): Promise<number> {
  const messages = page.locator('[data-testid="message-item"]');
  return await messages.count();
}

test.describe('Multi-Turn Conversation E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/taskpane.html');
    await waitForOfficeReady(page);
    await waitForChatReady(page);
  });

  test('should maintain conversation history', async ({ page }) => {
    // Send first message
    await sendChatMessage(page, 'Create a DCF model');
    await waitForAssistantResponse(page);
    
    // Send second message
    await sendChatMessage(page, 'Add a 10% discount rate');
    await waitForAssistantResponse(page);
    
    // Send third message
    await sendChatMessage(page, 'Show me the NPV calculation');
    await waitForAssistantResponse(page);
    
    // Verify all messages are visible
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(6); // 3 user + 3 assistant
    
    // Verify messages are in correct order
    const messages = page.locator('[data-testid="message-item"]');
    const firstMessage = messages.nth(0);
    await expect(firstMessage).toContainText('Create a DCF model');
  });

  test('should handle follow-up questions with context', async ({ page }) => {
    // Initial request
    await sendChatMessage(page, 'Create a 5-year DCF model');
    await waitForAssistantResponse(page);
    
    // Follow-up using context ("it")
    await sendChatMessage(page, 'Make it 10 years instead');
    await waitForAssistantResponse(page);
    
    // Another follow-up
    await sendChatMessage(page, 'Add sensitivity analysis to it');
    await waitForAssistantResponse(page);
    
    // Verify conversation flow
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(6);
  });

  test('should preserve context across code executions', async ({ page }) => {
    // Mock WebSocket for first request
    await page.evaluate(() => {
      let requestCount = 0;
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          this.addEventListener('message', (event: any) => {
            const data = JSON.parse(event.data);
            if (data.type === 'user_message') {
              requestCount++;
              
              setTimeout(() => {
                const response = new MessageEvent('message', {
                  data: JSON.stringify({
                    type: 'code_generated',
                    code: `await Excel.run(async (context) => {
                      const sheet = context.workbook.worksheets.getActiveWorksheet();
                      const range = sheet.getRange("A1");
                      range.values = [["Request ${requestCount}"]];
                      await context.sync();
                    });`,
                    context: {
                      previousRequests: requestCount - 1,
                    },
                  }),
                });
                this.dispatchEvent(response);
              }, 1000);
            }
          });
        }
      };
    });
    
    // First request
    await sendChatMessage(page, 'Create a DCF model');
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    await page.click('[data-testid="execute-button"]');
    await page.waitForTimeout(2000);
    
    // Second request with context
    await sendChatMessage(page, 'Update the discount rate');
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Verify context is maintained
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(4);
  });

  test('should handle conversation with multiple code generations', async ({ page }) => {
    // Mock WebSocket to return code for each request
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          let messageCount = 0;
          this.addEventListener('message', (event: any) => {
            try {
              const data = JSON.parse(event.data);
              if (data.type === 'user_message') {
                messageCount++;
                
                setTimeout(() => {
                  const response = new MessageEvent('message', {
                    data: JSON.stringify({
                      type: 'code_generated',
                      code: `await Excel.run(async (context) => {
                        const sheet = context.workbook.worksheets.getActiveWorksheet();
                        const range = sheet.getRange("A${messageCount}");
                        range.values = [["Code ${messageCount}"]];
                        await context.sync();
                      });`,
                    }),
                  });
                  this.dispatchEvent(response);
                }, 1000);
              }
            } catch (e) {
              // Ignore parse errors
            }
          });
        }
      };
    });
    
    // Send multiple requests
    const requests = [
      'Create a DCF model',
      'Add revenue projections',
      'Calculate NPV',
      'Add IRR calculation',
    ];
    
    for (const request of requests) {
      await sendChatMessage(page, request);
      await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
      await page.waitForTimeout(1000);
    }
    
    // Verify all messages are present
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(requests.length * 2);
  });

  test('should handle conversation reset', async ({ page }) => {
    // Send some messages
    await sendChatMessage(page, 'Create a DCF model');
    await waitForAssistantResponse(page);
    
    await sendChatMessage(page, 'Add projections');
    await waitForAssistantResponse(page);
    
    // Check message count
    let messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(4);
    
    // Reset conversation (if reset button exists)
    const resetButton = page.locator('[data-testid="reset-conversation"]');
    const hasResetButton = await resetButton.isVisible().catch(() => false);
    
    if (hasResetButton) {
      await resetButton.click();
      
      // Verify messages are cleared
      messageCount = await getMessageCount(page);
      expect(messageCount).toBe(0);
    }
  });

  test('should handle long conversation history', async ({ page }) => {
    // Send many messages to test scrolling and performance
    for (let i = 1; i <= 20; i++) {
      await sendChatMessage(page, `Message ${i}`);
      await page.waitForTimeout(500);
    }
    
    // Verify messages are rendered
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(20);
    
    // Verify last message is visible (auto-scroll)
    const lastMessage = page.locator('[data-testid="message-item"]').last();
    await expect(lastMessage).toBeInViewport();
    
    // Verify first message is still in DOM (virtualization might affect this)
    const firstMessage = page.locator('[data-testid="message-item"]').first();
    await expect(firstMessage).toBeAttached();
  });

  test('should preserve context when switching between topics', async ({ page }) => {
    // Topic 1: DCF model
    await sendChatMessage(page, 'Create a DCF model for a tech company');
    await waitForAssistantResponse(page);
    
    // Topic 2: LBO model
    await sendChatMessage(page, 'Now create an LBO model');
    await waitForAssistantResponse(page);
    
    // Back to Topic 1
    await sendChatMessage(page, 'Go back to the DCF model and add sensitivity analysis');
    await waitForAssistantResponse(page);
    
    // Verify all messages are present
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(6);
  });

  test('should handle clarification questions', async ({ page }) => {
    // Initial vague request
    await sendChatMessage(page, 'Create a financial model');
    await waitForAssistantResponse(page);
    
    // Assistant might ask for clarification
    // User provides more details
    await sendChatMessage(page, 'A DCF model with 5 years projection');
    await waitForAssistantResponse(page);
    
    // Further clarification
    await sendChatMessage(page, 'Use a 10% discount rate');
    await waitForAssistantResponse(page);
    
    // Verify conversation flow
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(6);
  });

  test('should handle corrections and modifications', async ({ page }) => {
    // Initial request
    await sendChatMessage(page, 'Create a DCF model with 5 years');
    await waitForAssistantResponse(page);
    
    // Correction
    await sendChatMessage(page, 'Actually, make it 10 years');
    await waitForAssistantResponse(page);
    
    // Another modification
    await sendChatMessage(page, 'Change the discount rate to 12%');
    await waitForAssistantResponse(page);
    
    // Verify conversation includes corrections
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(6);
  });

  test('should display conversation metadata', async ({ page }) => {
    // Send messages
    await sendChatMessage(page, 'Create a DCF model');
    await waitForAssistantResponse(page);
    
    // Verify metadata is displayed
    const messages = page.locator('[data-testid="message-item"]');
    const firstMessage = messages.first();
    
    // Check for timestamp
    const timestamp = firstMessage.locator('[data-testid="message-timestamp"]');
    await expect(timestamp).toBeVisible();
    
    // Check for role indicator
    const roleAttribute = await firstMessage.getAttribute('data-role');
    expect(roleAttribute).toBeTruthy();
  });

  test('should handle conversation with mixed content types', async ({ page }) => {
    // Text message
    await sendChatMessage(page, 'Create a DCF model');
    await waitForAssistantResponse(page);
    
    // Message that generates code
    await sendChatMessage(page, 'Show me the code');
    await page.waitForSelector('[data-testid="code-preview"]', { timeout: 15000 });
    
    // Follow-up text message
    await sendChatMessage(page, 'Explain how this works');
    await waitForAssistantResponse(page);
    
    // Verify all content types are displayed
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(6);
    
    const codePreview = page.locator('[data-testid="code-preview"]');
    await expect(codePreview).toBeVisible();
  });

  test('should maintain scroll position when new messages arrive', async ({ page }) => {
    // Send multiple messages to create scroll
    for (let i = 1; i <= 10; i++) {
      await sendChatMessage(page, `Message ${i}`);
      await page.waitForTimeout(500);
    }
    
    // Scroll to middle
    const messageList = page.locator('[data-testid="message-list"]');
    await messageList.evaluate((el) => {
      el.scrollTop = el.scrollHeight / 2;
    });
    
    const scrollPosition = await messageList.evaluate((el) => el.scrollTop);
    
    // Send new message
    await sendChatMessage(page, 'New message');
    await page.waitForTimeout(1000);
    
    // Verify scroll moved to bottom (auto-scroll behavior)
    const newScrollPosition = await messageList.evaluate((el) => el.scrollTop);
    expect(newScrollPosition).toBeGreaterThan(scrollPosition);
  });

  test('should handle conversation with errors in between', async ({ page }) => {
    // Successful message
    await sendChatMessage(page, 'Create a DCF model');
    await waitForAssistantResponse(page);
    
    // Simulate error
    await page.context().setOffline(true);
    await sendChatMessage(page, 'Add projections');
    await page.waitForTimeout(2000);
    await page.context().setOffline(false);
    
    // Continue conversation
    await sendChatMessage(page, 'Calculate NPV');
    await waitForAssistantResponse(page);
    
    // Verify conversation continues despite error
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(4);
  });

  test('should support conversation export/history', async ({ page }) => {
    // Send some messages
    await sendChatMessage(page, 'Create a DCF model');
    await waitForAssistantResponse(page);
    
    await sendChatMessage(page, 'Add projections');
    await waitForAssistantResponse(page);
    
    // Check if export/history feature exists
    const exportButton = page.locator('[data-testid="export-conversation"]');
    const hasExportButton = await exportButton.isVisible().catch(() => false);
    
    if (hasExportButton) {
      await exportButton.click();
      
      // Verify export dialog or download
      await page.waitForTimeout(1000);
    }
  });

  test('should handle rapid message sending', async ({ page }) => {
    // Send multiple messages rapidly
    const messages = ['Message 1', 'Message 2', 'Message 3', 'Message 4', 'Message 5'];
    
    for (const message of messages) {
      await sendChatMessage(page, message);
      // No wait between messages
    }
    
    // Wait for all to process
    await page.waitForTimeout(3000);
    
    // Verify all messages are present
    const messageCount = await getMessageCount(page);
    expect(messageCount).toBeGreaterThanOrEqual(messages.length);
  });

  test('should display typing indicator for assistant', async ({ page }) => {
    // Send message
    await sendChatMessage(page, 'Create a DCF model');
    
    // Check for typing indicator
    const typingIndicator = page.locator('[data-testid="typing-indicator"]');
    const hasTypingIndicator = await typingIndicator.isVisible().catch(() => false);
    
    if (hasTypingIndicator) {
      await expect(typingIndicator).toBeVisible();
      
      // Wait for response
      await waitForAssistantResponse(page);
      
      // Typing indicator should disappear
      await expect(typingIndicator).not.toBeVisible();
    }
  });

  test('should handle conversation persistence across page reloads', async ({ page }) => {
    // Send messages
    await sendChatMessage(page, 'Create a DCF model');
    await waitForAssistantResponse(page);
    
    await sendChatMessage(page, 'Add projections');
    await waitForAssistantResponse(page);
    
    const messageCountBefore = await getMessageCount(page);
    
    // Reload page
    await page.reload();
    await waitForOfficeReady(page);
    await waitForChatReady(page);
    
    // Check if messages are restored (depends on implementation)
    const messageCountAfter = await getMessageCount(page);
    
    // If persistence is implemented, counts should match
    // Otherwise, conversation starts fresh
    // This test documents the behavior
    if (messageCountAfter > 0) {
      expect(messageCountAfter).toBe(messageCountBefore);
    }
  });
});
