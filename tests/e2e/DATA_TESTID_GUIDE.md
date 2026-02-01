# Data Test ID Implementation Guide

This guide explains how to add `data-testid` attributes to React components for E2E testing.

## Why Data Test IDs?

Data test IDs provide:
- **Stability**: Don't break when CSS classes change
- **Clarity**: Explicit intent for testing
- **Performance**: Faster selector queries
- **Maintainability**: Easy to find and update

## Naming Convention

Use kebab-case with descriptive names:
- `data-testid="component-name"` - Main component container
- `data-testid="component-action"` - Action buttons
- `data-testid="component-status"` - Status indicators
- `data-testid="component-item"` - List items

## Required Data Test IDs

### Chat Components

#### ChatContainer.tsx
```tsx
<div data-testid="chat-container" className={styles.container}>
  <div data-testid="message-list-container" className={styles.messagesContainer}>
    <MessageList data-testid="message-list" />
  </div>
  
  {pendingCode && (
    <div data-testid="code-preview-container" className={styles.codePreviewContainer}>
      <CodePreview data-testid="code-preview" />
    </div>
  )}
  
  <div data-testid="input-container" className={styles.inputContainer}>
    <InputBox data-testid="chat-input" />
  </div>
</div>
```

#### MessageList.tsx
```tsx
<div data-testid="message-list" className={styles.container}>
  {messages.map((message, index) => (
    <MessageItem
      key={index}
      data-testid="message-item"
      data-role={message.role}
      message={message}
    />
  ))}
</div>
```

#### MessageItem.tsx
```tsx
<div 
  data-testid="message-item" 
  data-role={message.role}
  className={styles.messageItem}
>
  <div data-testid="message-content">{message.content}</div>
  <div data-testid="message-timestamp">{formatTimestamp(message.timestamp)}</div>
</div>
```

#### InputBox.tsx
```tsx
<div data-testid="input-box" className={styles.container}>
  <Textarea
    data-testid="chat-input"
    ref={textareaRef}
    value={value}
    onChange={handleChange}
  />
  
  <Button
    data-testid="send-button"
    onClick={handleSend}
    disabled={!canSend}
  >
    Send
  </Button>
  
  <div data-testid="character-count">
    {value.length} / {maxLength}
  </div>
</div>
```

#### CodePreview.tsx
```tsx
<div data-testid="code-preview" className={styles.container}>
  <div data-testid="code-preview-header" className={styles.header}>
    <Text data-testid="code-preview-title">Generated Code</Text>
    <Button
      data-testid="copy-button"
      icon={<CopyRegular />}
      onClick={handleCopy}
    />
  </div>

  <div data-testid="code-block" className={styles.codeBlock}>
    <pre>
      <code ref={codeRef} className="language-javascript">
        {code}
      </code>
    </pre>
  </div>

  {executionStatus && (
    <div data-testid="execution-status" className={styles.statusContainer}>
      {executionStatus === 'success' && (
        <>
          <CheckmarkCircleRegular data-testid="success-icon" />
          <Text>Code executed successfully</Text>
          {executionResult && (
            <div data-testid="execution-results">
              {executionResult.executionTime && (
                <Text data-testid="execution-time">
                  {executionResult.executionTime}ms
                </Text>
              )}
              {executionResult.affectedRanges && (
                <Text data-testid="affected-ranges">
                  {executionResult.affectedRanges.join(', ')}
                </Text>
              )}
            </div>
          )}
        </>
      )}
      
      {executionStatus === 'error' && (
        <>
          <ErrorCircleRegular data-testid="error-icon" />
          <Text data-testid="error-message">
            {executionResult?.error}
          </Text>
        </>
      )}
    </div>
  )}

  {showActions && (
    <div data-testid="code-actions" className={styles.actions}>
      <Button
        data-testid="cancel-button"
        onClick={onCancel}
      >
        Cancel
      </Button>
      <Button
        data-testid="execute-button"
        onClick={onExecute}
      >
        Execute in Excel
      </Button>
    </div>
  )}
</div>
```

### Status Components

#### Connection Status
```tsx
<div data-testid="connection-status" className={styles.status}>
  {isConnected ? 'Connected' : 'Disconnected'}
</div>
```

#### Error Toast
```tsx
<Toast data-testid="error-toast" appearance="error">
  <div data-testid="error-message">{errorMessage}</div>
  {showRetry && (
    <Button data-testid="retry-button" onClick={onRetry}>
      Retry
    </Button>
  )}
</Toast>
```

#### Typing Indicator
```tsx
<div data-testid="typing-indicator" className={styles.typing}>
  <Spinner size="small" />
  <Text>Assistant is typing...</Text>
</div>
```

#### Error Boundary
```tsx
<div data-testid="error-boundary" className={styles.errorBoundary}>
  <Text>Something went wrong</Text>
  <Button data-testid="error-boundary-reset" onClick={reset}>
    Try Again
  </Button>
</div>
```

## Implementation Checklist

### Phase 1: Core Components
- [ ] ChatContainer - Main container
- [ ] MessageList - Message list
- [ ] MessageItem - Individual messages
- [ ] InputBox - Chat input
- [ ] CodePreview - Code preview

### Phase 2: Status Components
- [ ] Connection status indicator
- [ ] Error toast notifications
- [ ] Typing indicator
- [ ] Loading spinners

### Phase 3: Action Components
- [ ] Send button
- [ ] Execute button
- [ ] Cancel button
- [ ] Copy button
- [ ] Retry button

### Phase 4: Result Components
- [ ] Execution status
- [ ] Execution results
- [ ] Error messages
- [ ] Success indicators

## Testing Data Test IDs

After adding data-testid attributes, verify they work:

```typescript
// In your test file
import { test, expect } from '@playwright/test';

test('should find element by data-testid', async ({ page }) => {
  await page.goto('/taskpane.html');
  
  // Find element
  const element = page.locator('[data-testid="chat-container"]');
  
  // Verify it exists
  await expect(element).toBeVisible();
});
```

## Best Practices

### DO:
✅ Use descriptive, semantic names
✅ Add to all interactive elements
✅ Add to elements that display dynamic content
✅ Use kebab-case naming
✅ Document all test IDs in this guide

### DON'T:
❌ Use generic names like "button1", "div2"
❌ Duplicate test IDs on the same page
❌ Use test IDs for styling
❌ Change test IDs without updating tests
❌ Add test IDs to every single element

## Updating Tests

When adding new data-testid attributes:

1. Add the attribute to the component
2. Update this guide with the new test ID
3. Update relevant E2E tests to use the new test ID
4. Run tests to verify: `npm run test:e2e`

## Troubleshooting

### Element not found
- Verify the data-testid attribute is added to the component
- Check if the element is rendered conditionally
- Ensure the component is mounted before querying

### Duplicate test IDs
- Search codebase for duplicate test IDs
- Make test IDs more specific (e.g., "chat-send-button" vs "send-button")

### Test flakiness
- Add proper waits before querying elements
- Use `waitForSelector` with appropriate timeouts
- Check if element is visible before interacting

## Resources

- [Playwright Locators](https://playwright.dev/docs/locators)
- [Testing Library Best Practices](https://testing-library.com/docs/queries/about/#priority)
- [React Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
