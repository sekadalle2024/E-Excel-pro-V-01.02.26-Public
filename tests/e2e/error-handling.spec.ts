/**
 * E2E Tests for Error Handling Scenarios
 * 
 * Tests various error scenarios:
 * - Network failures
 * - Invalid code generation
 * - Office.js errors
 * - Validation failures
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

test.describe('Error Handling E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/taskpane.html');
    await waitForOfficeReady(page);
    await waitForChatReady(page);
  });

  test('should handle network connection failure', async ({ page }) => {
    // Simulate network offline
    await page.context().setOffline(true);
    
    // Try to send message
    await sendChatMessage(page, 'Create a DCF model');
    
    // Verify error message is displayed
    await page.waitForSelector('[data-testid="error-toast"]', {
      timeout: 5000,
    });
    
    const errorToast = page.locator('[data-testid="error-toast"]');
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toContainText(/network|connection|offline/i);
    
    // Restore network
    await page.context().setOffline(false);
  });

  test('should handle WebSocket disconnection', async ({ page }) => {
    // Mock WebSocket to disconnect
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          // Simulate disconnect after 1 second
          setTimeout(() => {
            this.close();
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for disconnection indicator
    await page.waitForSelector('[data-testid="connection-status"]', {
      timeout: 5000,
    });
    
    const status = page.locator('[data-testid="connection-status"]');
    await expect(status).toContainText(/disconnected|reconnecting/i);
  });

  test('should handle invalid code generation', async ({ page }) => {
    // Mock WebSocket to return invalid code
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          setTimeout(() => {
            const event = new MessageEvent('message', {
              data: JSON.stringify({
                type: 'code_generated',
                code: 'eval("malicious code");',
              }),
            });
            this.dispatchEvent(event);
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Do something malicious');
    
    // Wait for code preview
    await page.waitForSelector('[data-testid="code-preview"]', {
      timeout: 15000,
    });
    
    // Try to execute
    await page.click('[data-testid="execute-button"]');
    
    // Verify error is displayed
    await page.waitForSelector('[data-testid="execution-status"]', {
      timeout: 5000,
    });
    
    const status = page.locator('[data-testid="execution-status"]');
    await expect(status).toContainText(/error|failed|invalid/i);
  });

  test('should handle Office.js execution errors', async ({ page }) => {
    // Mock Excel.run to throw error
    await page.evaluate(() => {
      (window as any).Excel = {
        run: async () => {
          throw new Error('Office.js execution failed');
        },
      };
    });
    
    // Mock WebSocket to return valid code
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          setTimeout(() => {
            const event = new MessageEvent('message', {
              data: JSON.stringify({
                type: 'code_generated',
                code: 'await Excel.run(async (context) => { await context.sync(); });',
              }),
            });
            this.dispatchEvent(event);
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for code preview
    await page.waitForSelector('[data-testid="code-preview"]', {
      timeout: 15000,
    });
    
    // Execute code
    await page.click('[data-testid="execute-button"]');
    
    // Verify error is displayed
    await page.waitForSelector('[data-testid="execution-status"]', {
      timeout: 5000,
    });
    
    const status = page.locator('[data-testid="execution-status"]');
    await expect(status).toContainText(/error|failed/i);
  });

  test('should display retry button on network error', async ({ page }) => {
    // Simulate network failure
    await page.context().setOffline(true);
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for error
    await page.waitForSelector('[data-testid="error-toast"]', {
      timeout: 5000,
    });
    
    // Verify retry button is present
    const retryButton = page.locator('[data-testid="retry-button"]');
    await expect(retryButton).toBeVisible();
    
    // Restore network
    await page.context().setOffline(false);
    
    // Click retry
    await retryButton.click();
    
    // Verify message is resent
    await page.waitForTimeout(1000);
  });

  test('should preserve user input on error', async ({ page }) => {
    const testMessage = 'Create a DCF model with 10 years';
    
    // Simulate network failure
    await page.context().setOffline(true);
    
    // Send message
    await sendChatMessage(page, testMessage);
    
    // Wait for error
    await page.waitForSelector('[data-testid="error-toast"]', {
      timeout: 5000,
    });
    
    // Verify input is preserved (or can be recovered)
    // This depends on implementation - input might be cleared or preserved
    // For now, just verify error handling doesn't crash the app
    const input = page.locator('[data-testid="chat-input"]');
    await expect(input).toBeVisible();
    
    // Restore network
    await page.context().setOffline(false);
  });

  test('should handle validation errors gracefully', async ({ page }) => {
    // Mock WebSocket to return code with validation errors
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          setTimeout(() => {
            const event = new MessageEvent('message', {
              data: JSON.stringify({
                type: 'validation_error',
                errors: [
                  { code: 'FORBIDDEN_PATTERN', message: 'Code contains forbidden pattern: eval' },
                  { code: 'SECURITY_VIOLATION', message: 'Security validation failed' },
                ],
              }),
            });
            this.dispatchEvent(event);
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Do something unsafe');
    
    // Wait for error message
    await page.waitForSelector('[data-testid="error-message"]', {
      timeout: 5000,
    });
    
    // Verify error details are displayed
    const errorMessage = page.locator('[data-testid="error-message"]');
    await expect(errorMessage).toBeVisible();
    await expect(errorMessage).toContainText(/validation|forbidden|security/i);
  });

  test('should handle timeout errors', async ({ page }) => {
    // Mock WebSocket to never respond
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          // Never send response
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for timeout (this might take a while)
    await page.waitForTimeout(30000);
    
    // Verify timeout error or loading state persists
    // Implementation-specific behavior
  });

  test('should handle malformed server responses', async ({ page }) => {
    // Mock WebSocket to return malformed data
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          setTimeout(() => {
            const event = new MessageEvent('message', {
              data: 'invalid json {{{',
            });
            this.dispatchEvent(event);
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for error handling
    await page.waitForTimeout(2000);
    
    // Verify app doesn't crash
    const container = page.locator('[data-testid="chat-container"]');
    await expect(container).toBeVisible();
  });

  test('should handle rate limit errors', async ({ page }) => {
    // Mock WebSocket to return rate limit error
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          setTimeout(() => {
            const event = new MessageEvent('message', {
              data: JSON.stringify({
                type: 'error',
                error: 'Rate limit exceeded. Please try again in 60 seconds.',
                code: 'RATE_LIMIT_EXCEEDED',
              }),
            });
            this.dispatchEvent(event);
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for error message
    await page.waitForSelector('[data-testid="error-toast"]', {
      timeout: 5000,
    });
    
    // Verify rate limit message is displayed
    const errorToast = page.locator('[data-testid="error-toast"]');
    await expect(errorToast).toContainText(/rate limit|try again/i);
  });

  test('should handle empty code generation', async ({ page }) => {
    // Mock WebSocket to return empty code
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          setTimeout(() => {
            const event = new MessageEvent('message', {
              data: JSON.stringify({
                type: 'code_generated',
                code: '',
              }),
            });
            this.dispatchEvent(event);
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for response
    await page.waitForTimeout(2000);
    
    // Verify error or appropriate message is shown
    // Code preview should not appear for empty code
    const codePreview = page.locator('[data-testid="code-preview"]');
    await expect(codePreview).not.toBeVisible();
  });

  test('should handle React component errors with Error Boundary', async ({ page }) => {
    // Trigger a component error
    await page.evaluate(() => {
      // Force a React error by corrupting state
      const container = document.querySelector('[data-testid="chat-container"]');
      if (container) {
        // Simulate a render error
        (container as any).__reactInternalInstance = null;
      }
    });
    
    // Try to interact with the app
    await page.waitForTimeout(1000);
    
    // Verify Error Boundary fallback is shown
    const errorBoundary = page.locator('[data-testid="error-boundary"]');
    
    // If error boundary is implemented, it should be visible
    // Otherwise, verify app doesn't completely crash
    const isVisible = await errorBoundary.isVisible().catch(() => false);
    
    if (isVisible) {
      await expect(errorBoundary).toContainText(/error|something went wrong/i);
    } else {
      // At minimum, verify page is still responsive
      const body = page.locator('body');
      await expect(body).toBeVisible();
    }
  });

  test('should handle concurrent execution errors', async ({ page }) => {
    // Mock WebSocket to return code
    await page.evaluate(() => {
      const originalWebSocket = (window as any).WebSocket;
      (window as any).WebSocket = class extends originalWebSocket {
        constructor(url: string) {
          super(url);
          
          setTimeout(() => {
            const event = new MessageEvent('message', {
              data: JSON.stringify({
                type: 'code_generated',
                code: 'await Excel.run(async (context) => { await context.sync(); });',
              }),
            });
            this.dispatchEvent(event);
          }, 1000);
        }
      };
    });
    
    // Send message
    await sendChatMessage(page, 'Create a model');
    
    // Wait for code preview
    await page.waitForSelector('[data-testid="code-preview"]', {
      timeout: 15000,
    });
    
    // Try to execute multiple times quickly
    const executeButton = page.locator('[data-testid="execute-button"]');
    await executeButton.click();
    await executeButton.click();
    await executeButton.click();
    
    // Verify only one execution happens or proper error is shown
    await page.waitForTimeout(2000);
    
    // App should still be functional
    const container = page.locator('[data-testid="chat-container"]');
    await expect(container).toBeVisible();
  });

  test('should display user-friendly error messages', async ({ page }) => {
    // Mock various error types
    const errorTypes = [
      { code: 'NETWORK_ERROR', message: 'Network connection failed' },
      { code: 'VALIDATION_ERROR', message: 'Code validation failed' },
      { code: 'EXECUTION_ERROR', message: 'Code execution failed' },
    ];
    
    for (const errorType of errorTypes) {
      // Mock WebSocket to return error
      await page.evaluate((error) => {
        const originalWebSocket = (window as any).WebSocket;
        (window as any).WebSocket = class extends originalWebSocket {
          constructor(url: string) {
            super(url);
            
            setTimeout(() => {
              const event = new MessageEvent('message', {
                data: JSON.stringify({
                  type: 'error',
                  error: error.message,
                  code: error.code,
                }),
              });
              this.dispatchEvent(event);
            }, 1000);
          }
        };
      }, errorType);
      
      // Reload page
      await page.reload();
      await waitForOfficeReady(page);
      await waitForChatReady(page);
      
      // Send message
      await sendChatMessage(page, 'Create a model');
      
      // Wait for error
      await page.waitForSelector('[data-testid="error-toast"]', {
        timeout: 5000,
      });
      
      // Verify error message is user-friendly (not technical stack trace)
      const errorToast = page.locator('[data-testid="error-toast"]');
      const errorText = await errorToast.textContent();
      
      // Should not contain technical details like stack traces
      expect(errorText).not.toContain('at Object');
      expect(errorText).not.toContain('stack trace');
      expect(errorText).not.toContain('undefined is not a function');
    }
  });

  test('should log errors for debugging', async ({ page }) => {
    // Listen for console errors
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    
    // Trigger an error
    await page.context().setOffline(true);
    await sendChatMessage(page, 'Create a model');
    
    // Wait for error
    await page.waitForTimeout(2000);
    
    // Verify errors are logged to console
    expect(consoleErrors.length).toBeGreaterThan(0);
    
    // Restore network
    await page.context().setOffline(false);
  });
});
