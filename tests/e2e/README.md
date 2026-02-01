# End-to-End Tests for AI Financial Modeler

This directory contains Playwright-based end-to-end tests for the Excel Add-in.

## Test Structure

### Test Files

1. **chat-workflow.spec.ts** - Tests the complete chat workflow
   - Loading taskpane and displaying chat interface
   - Sending messages and receiving responses
   - Code preview display
   - Code execution and cancellation
   - Input validation and character limits
   - Auto-resize textarea
   - Message scrolling and timestamps

2. **error-handling.spec.ts** - Tests error handling scenarios
   - Network connection failures
   - WebSocket disconnections
   - Invalid code generation
   - Office.js execution errors
   - Validation errors
   - Timeout errors
   - Rate limit errors
   - React component errors with Error Boundary

3. **multi-turn-conversation.spec.ts** - Tests conversation with context
   - Conversation history maintenance
   - Follow-up questions with context
   - Context preservation across code executions
   - Multiple code generations
   - Conversation reset
   - Long conversation history
   - Topic switching
   - Clarification questions

4. **code-execution-workflow.spec.ts** - Tests code preview and execution
   - Code preview with syntax highlighting
   - Copy to clipboard functionality
   - Execute and cancel buttons
   - Execution status display
   - Success and error states
   - Execution results and affected ranges
   - Complex code handling
   - Multiple executions in sequence

### Helper Functions

The `helpers.ts` file provides common utilities:
- `waitForOfficeReady()` - Wait for Office.js initialization
- `waitForChatReady()` - Wait for chat interface to be ready
- `sendChatMessage()` - Send a message in chat
- `mockCodeGeneration()` - Mock WebSocket code generation
- `mockExcelRun()` - Mock Excel.run execution
- `MOCK_CODE_SAMPLES` - Pre-defined code samples for testing
- `TEST_MESSAGES` - Common test messages

## Running Tests

### Run all E2E tests
```bash
npm run test:e2e
```

### Run specific test file
```bash
npx playwright test tests/e2e/chat-workflow.spec.ts
```

### Run tests in headed mode (see browser)
```bash
npx playwright test --headed
```

### Run tests in debug mode
```bash
npx playwright test --debug
```

### Run tests with UI mode
```bash
npx playwright test --ui
```

## Test Requirements

### Prerequisites
1. Node.js 18+ installed
2. Dependencies installed (`npm install`)
3. Development server running (`npm run dev`) or configured in playwright.config.ts

### Office.js Mocking
Since Playwright runs in a browser context without Excel, we mock Office.js:
- `Office` global object
- `Excel.run()` method
- Excel context and API methods

### WebSocket Mocking
Tests mock WebSocket connections to simulate backend responses:
- Code generation responses
- Error responses
- Validation results

## Data Test IDs

Components use `data-testid` attributes for reliable test selectors:

### Chat Components
- `chat-container` - Main chat container
- `message-list` - Message list container
- `message-item` - Individual message
- `message-timestamp` - Message timestamp
- `chat-input` - Chat input textarea
- `send-button` - Send message button
- `character-count` - Character count display

### Code Preview Components
- `code-preview` - Code preview container
- `code-preview-header` - Code preview header
- `code-block` - Code block with syntax highlighting
- `copy-button` - Copy to clipboard button
- `execute-button` - Execute code button
- `cancel-button` - Cancel execution button
- `execution-status` - Execution status display
- `execution-results` - Execution results
- `execution-time` - Execution time display
- `affected-ranges` - Affected ranges display
- `success-icon` - Success icon
- `error-icon` - Error icon
- `error-message` - Error message display

### Status Components
- `connection-status` - WebSocket connection status
- `error-toast` - Error toast notification
- `retry-button` - Retry button
- `typing-indicator` - Typing indicator
- `error-boundary` - Error boundary fallback

## Writing New Tests

### Basic Test Structure
```typescript
import { test, expect } from '@playwright/test';
import { setupTestEnvironment, sendChatMessage } from './helpers';

test.describe('My Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    await setupTestEnvironment(page);
  });

  test('should do something', async ({ page }) => {
    await sendChatMessage(page, 'Test message');
    
    const result = page.locator('[data-testid="result"]');
    await expect(result).toBeVisible();
  });
});
```

### Best Practices
1. Use `data-testid` attributes instead of CSS selectors
2. Use helper functions from `helpers.ts`
3. Mock external dependencies (Office.js, WebSocket)
4. Wait for elements with appropriate timeouts
5. Clean up state between tests
6. Use descriptive test names
7. Group related tests in describe blocks
8. Add comments for complex test logic

### Debugging Tests
1. Use `--headed` flag to see browser
2. Use `--debug` flag to step through tests
3. Add `await page.pause()` to pause execution
4. Use `await page.screenshot()` to capture state
5. Check console logs with `page.on('console')`

## CI/CD Integration

Tests run automatically in CI/CD pipeline:
- On pull requests
- On main branch commits
- Nightly builds

### CI Configuration
```yaml
- name: Run E2E tests
  run: npm run test:e2e
  env:
    CI: true
```

## Coverage

E2E tests cover:
- ✅ Complete user workflows
- ✅ Error scenarios
- ✅ Multi-turn conversations
- ✅ Code execution workflow
- ✅ Network failures
- ✅ Office.js integration
- ✅ WebSocket communication

## Troubleshooting

### Tests fail with timeout
- Increase timeout in test or config
- Check if development server is running
- Verify network connectivity

### Office.js not found
- Ensure Office.js is mocked in test
- Check `waitForOfficeReady()` helper

### WebSocket connection fails
- Mock WebSocket in test
- Check backend server status

### Element not found
- Verify `data-testid` attribute exists
- Check if element is rendered conditionally
- Wait for element with appropriate timeout

## Future Enhancements

- [ ] Visual regression testing
- [ ] Performance testing
- [ ] Accessibility testing
- [ ] Cross-browser testing
- [ ] Mobile viewport testing
- [ ] Video recording of test runs
- [ ] Test report generation
- [ ] Parallel test execution
