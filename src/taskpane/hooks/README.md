# Office.js React Hooks

This directory contains custom React hooks for the AI Financial Modeler Excel Add-in. These hooks provide a clean, reusable interface for Office.js integration, code execution, and WebSocket communication.

## Available Hooks

### 1. useOfficeContext

Detects and manages Office.js initialization.

**Features:**
- Office.js initialization detection using `Office.onReady`
- Excel host verification
- Platform and version detection
- Graceful error handling

**Usage:**
```typescript
import { useOfficeContext } from '@/hooks';

function MyComponent() {
  const { isReady, isInitializing, error, context, isExcelHost } = useOfficeContext();

  if (isInitializing) {
    return <div>Loading Office.js...</div>;
  }

  if (error || !isReady) {
    return <div>Error: {error}</div>;
  }

  if (!isExcelHost) {
    return <div>This add-in requires Excel</div>;
  }

  return <div>Office.js ready! Host: {context?.host}</div>;
}
```

**Return Values:**
- `isReady: boolean` - True when Office.js is fully initialized
- `isInitializing: boolean` - True during initialization
- `error: string | null` - Error message if initialization fails
- `context: OfficeContextInfo | null` - Office context information
- `isExcelHost: boolean` - True if running in Excel
- `officeVersion: string | null` - Office version string

---

### 2. useExcelExecutor

Executes Office.js code with state management and error handling.

**Features:**
- REPLEngine instance management
- Code execution with loading states
- Execution history tracking
- Performance statistics
- User-friendly error messages

**Usage:**
```typescript
import { useExcelExecutor } from '@/hooks';

function CodeExecutor() {
  const {
    executeCode,
    isExecuting,
    lastResult,
    executionHistory,
    executionStats,
    clearHistory,
    error,
  } = useExcelExecutor();

  const handleExecute = async () => {
    const code = `
      await Excel.run(async (context) => {
        const sheet = context.workbook.worksheets.getActiveWorksheet();
        const range = sheet.getRange("A1");
        range.values = [["Hello from AI!"]];
        await context.sync();
      });
    `;

    const result = await executeCode(code);
    
    if (result.success) {
      console.log('Success!', result);
    } else {
      console.error('Failed:', result.error);
    }
  };

  return (
    <div>
      <button onClick={handleExecute} disabled={isExecuting}>
        {isExecuting ? 'Executing...' : 'Execute Code'}
      </button>
      
      {error && <div style={{ color: 'red' }}>{error}</div>}
      
      <div>
        <h3>Stats</h3>
        <p>Total: {executionStats.totalExecutions}</p>
        <p>Success Rate: {executionStats.successRate.toFixed(1)}%</p>
        <p>Avg Time: {executionStats.averageExecutionTime.toFixed(2)}ms</p>
      </div>
      
      <button onClick={clearHistory}>Clear History</button>
    </div>
  );
}
```

**Return Values:**
- `executeCode: (code: string) => Promise<ExecutionResult>` - Execute Office.js code
- `isExecuting: boolean` - True during code execution
- `lastResult: ExecutionResult | null` - Result of last execution
- `executionHistory: Array<ExecutionResult & {...}>` - Full execution history
- `executionStats: {...}` - Performance statistics
- `clearHistory: () => void` - Clear execution history
- `error: string | null` - Last error message

---

### 3. useChat

Manages WebSocket connection for real-time chat with the backend.

**Features:**
- WebSocket connection management
- Message sending and receiving
- Streaming message support
- Automatic reconnection with exponential backoff
- Connection status tracking

**Usage:**
```typescript
import { useChat } from '@/hooks';

function ChatInterface() {
  const {
    messages,
    sendMessage,
    isConnected,
    isConnecting,
    connectionError,
    conversationId,
    streamingMessageId,
    clearMessages,
    reconnect,
  } = useChat({
    serverUrl: 'http://localhost:3001',
    autoConnect: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  const handleSend = (content: string) => {
    if (!isConnected) {
      alert('Not connected to server');
      return;
    }
    sendMessage(content);
  };

  return (
    <div>
      <div>
        Status: {isConnected ? '✅ Connected' : '❌ Disconnected'}
        {isConnecting && ' (Connecting...)'}
        {connectionError && <span style={{ color: 'red' }}> - {connectionError}</span>}
      </div>

      <div>
        {messages.map((msg) => (
          <div key={msg.id}>
            <strong>{msg.role}:</strong> {msg.content}
            {msg.metadata?.isStreaming && ' (streaming...)'}
          </div>
        ))}
      </div>

      <input
        type="text"
        onKeyPress={(e) => {
          if (e.key === 'Enter') {
            handleSend(e.currentTarget.value);
            e.currentTarget.value = '';
          }
        }}
        disabled={!isConnected}
      />

      <button onClick={clearMessages}>Clear</button>
      {!isConnected && <button onClick={reconnect}>Reconnect</button>}
    </div>
  );
}
```

**Options:**
- `serverUrl?: string` - WebSocket server URL (default: from env or localhost:3001)
- `autoConnect?: boolean` - Auto-connect on mount (default: true)
- `reconnectionAttempts?: number` - Max reconnection attempts (default: 5)
- `reconnectionDelay?: number` - Initial reconnection delay in ms (default: 2000)

**Return Values:**
- `messages: ChatMessage[]` - Array of chat messages
- `sendMessage: (content: string) => void` - Send a message
- `isConnected: boolean` - WebSocket connection status
- `isConnecting: boolean` - True during connection attempt
- `connectionError: string | null` - Connection error message
- `conversationId: string` - Unique conversation ID
- `streamingMessageId: string | null` - ID of currently streaming message
- `clearMessages: () => void` - Clear all messages
- `reconnect: () => void` - Manually reconnect
- `disconnect: () => void` - Disconnect WebSocket

---

## Complete Example

See `demo-office-hooks.tsx` in the root directory for a complete example that uses all three hooks together.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React Component                          │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │useOfficeCtx  │  │useExcelExec  │  │   useChat    │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                  │                  │              │
└─────────┼──────────────────┼──────────────────┼─────────────┘
          │                  │                  │
          ▼                  ▼                  ▼
    ┌─────────┐      ┌─────────────┐    ┌──────────┐
    │Office.js│      │ExcelExecutor│    │Socket.io │
    │  API    │      │   Service   │    │  Client  │
    └─────────┘      └─────────────┘    └──────────┘
          │                  │                  │
          ▼                  ▼                  ▼
    ┌─────────┐      ┌─────────────┐    ┌──────────┐
    │  Excel  │      │Office.js API│    │ Backend  │
    │Document │      │  (REPL)     │    │  Server  │
    └─────────┘      └─────────────┘    └──────────┘
```

## Requirements

These hooks satisfy the following requirements from the design document:

- **Requirement 1.1**: Natural language conversation interface
- **Requirement 2.3**: Secure REPL Engine execution
- **Requirement 2.5**: Performance monitoring
- **Requirement 6.1**: Responsive taskpane interface

## Testing

Unit tests for these hooks should be created in `tests/unit/hooks/` directory. Example test structure:

```typescript
import { renderHook, act } from '@testing-library/react-hooks';
import { useExcelExecutor } from './useExcelExecutor';

describe('useExcelExecutor', () => {
  it('should initialize with default state', () => {
    const { result } = renderHook(() => useExcelExecutor());
    
    expect(result.current.isExecuting).toBe(false);
    expect(result.current.lastResult).toBe(null);
    expect(result.current.error).toBe(null);
  });

  it('should execute code successfully', async () => {
    const { result } = renderHook(() => useExcelExecutor());
    
    await act(async () => {
      const execResult = await result.current.executeCode('valid code');
      expect(execResult.success).toBe(true);
    });
  });
});
```

## Best Practices

1. **Always check `isReady` before executing code**
   ```typescript
   if (isReady) {
     await executeCode(code);
   }
   ```

2. **Handle connection errors gracefully**
   ```typescript
   if (connectionError) {
     // Show user-friendly error message
     // Offer reconnect option
   }
   ```

3. **Use loading states for better UX**
   ```typescript
   <button disabled={isExecuting || !isConnected}>
     {isExecuting ? 'Executing...' : 'Execute'}
   </button>
   ```

4. **Clean up on unmount**
   - All hooks handle cleanup automatically
   - WebSocket disconnects on unmount
   - No manual cleanup needed

## Troubleshooting

### Office.js not initializing
- Ensure the add-in is running in Excel
- Check that Office.js script is loaded in HTML
- Verify manifest.xml is properly configured

### WebSocket connection fails
- Check backend server is running on correct port
- Verify CORS settings allow frontend origin
- Check firewall/proxy settings

### Code execution fails
- Ensure code is wrapped in `Excel.run()`
- Check for syntax errors in generated code
- Verify SecurityValidator has approved the code

## License

Part of the AI Financial Modeler project.
