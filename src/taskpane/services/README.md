# Frontend Services

This directory contains frontend service modules for the AI Financial Modeler.

## Services

### APIClient

HTTP client for REST API calls to the backend.

**Features:**
- Axios-based HTTP client with TypeScript support
- Automatic authentication token injection
- Request/response interceptors
- Retry logic with exponential backoff
- Comprehensive error handling

**Usage:**

```typescript
import { initializeAPIClient } from './services';

// Initialize the client (typically in app initialization)
const apiClient = initializeAPIClient();

// Make API calls
try {
  const data = await apiClient.get('/api/health');
  console.log('Health check:', data);
} catch (error) {
  console.error('API error:', error);
}

// Set authentication token
apiClient.setAuthToken('your-jwt-token');

// POST request
const response = await apiClient.post('/api/chat', {
  content: 'Create a DCF model',
  conversationId: 'abc-123',
});
```

### WebSocketClient

Real-time WebSocket client for streaming communication.

**Features:**
- Socket.io client with TypeScript support
- Automatic reconnection with exponential backoff
- Typed event emitters
- Connection state management
- Error handling

**Usage:**

```typescript
import { createWebSocketClient } from './services';

// Create WebSocket client
const wsClient = createWebSocketClient({
  url: 'wss://localhost:3001',
  authToken: 'your-jwt-token',
  reconnectionAttempts: 5,
});

// Connect to server
wsClient.connect();

// Listen for messages
const unsubscribe = wsClient.onMessage((message) => {
  console.log('Received message:', message);
});

// Listen for streaming chunks
wsClient.onStreamingChunk((chunk) => {
  console.log('Streaming chunk:', chunk.content);
});

// Send a message
wsClient.sendMessage({
  id: 'msg-123',
  role: 'user',
  content: 'Create a DCF model',
  timestamp: new Date(),
  conversationId: 'conv-123',
});

// Check connection state
if (wsClient.isConnected()) {
  console.log('WebSocket is connected');
}

// Cleanup
unsubscribe();
wsClient.disconnect();
```

### ExcelExecutor

REPL engine for executing Office.js code dynamically.

**Features:**
- Secure code execution with AsyncFunction
- Office.js API integration
- Error handling for OfficeExtension errors
- Performance monitoring

**Usage:**

```typescript
import { ExcelExecutor } from './services';

const executor = new ExcelExecutor();

// Execute Office.js code
const result = await executor.runDynamicScript(`
  await Excel.run(async (context) => {
    const sheet = context.workbook.worksheets.getActiveWorksheet();
    const range = sheet.getRange('A1');
    range.values = [['Hello, World!']];
    await context.sync();
  });
`);

if (result.success) {
  console.log('Execution successful:', result.executionTime);
} else {
  console.error('Execution failed:', result.error);
}
```

## Integration Example

Here's how to use these services together in a React component:

```typescript
import { useEffect, useState } from 'react';
import { initializeAPIClient, createWebSocketClient, ExcelExecutor } from './services';

function ChatComponent() {
  const [apiClient] = useState(() => initializeAPIClient());
  const [wsClient] = useState(() => createWebSocketClient({
    url: import.meta.env.VITE_WS_URL || 'wss://localhost:3001',
  }));
  const [executor] = useState(() => new ExcelExecutor());

  useEffect(() => {
    // Connect WebSocket
    wsClient.connect();

    // Listen for messages
    const unsubscribe = wsClient.onMessage(async (message) => {
      if (message.metadata?.codeBlock?.isExecutable) {
        // Execute code in Excel
        const result = await executor.runDynamicScript(
          message.metadata.codeBlock.code
        );
        console.log('Execution result:', result);
      }
    });

    // Cleanup
    return () => {
      unsubscribe();
      wsClient.disconnect();
    };
  }, [wsClient, executor]);

  const sendMessage = async (content: string) => {
    const message = {
      id: crypto.randomUUID(),
      role: 'user' as const,
      content,
      timestamp: new Date(),
      conversationId: 'conv-123',
    };

    wsClient.sendMessage(message);
  };

  return (
    <div>
      <button onClick={() => sendMessage('Create a DCF model')}>
        Send Message
      </button>
    </div>
  );
}
```

## Environment Variables

Make sure these environment variables are set in your `.env` file:

```bash
# API base URL
VITE_API_URL=https://localhost:3001

# WebSocket URL
VITE_WS_URL=wss://localhost:3001
```

## Error Handling

All services use the shared error types from `src/shared/constants/errors.ts`:

```typescript
import { APIError } from './services';
import { ErrorCode } from '../shared/constants/errors';

try {
  await apiClient.get('/api/data');
} catch (error) {
  const apiError = error as APIError;
  
  if (apiError.code === ErrorCode.RATE_LIMIT_EXCEEDED) {
    console.log('Rate limit exceeded, please wait');
  } else if (apiError.code === ErrorCode.NETWORK_ERROR) {
    console.log('Network error, check connection');
  }
}
```

## Testing

Services can be tested with mocked dependencies:

```typescript
import { APIClient } from './apiClient';
import axios from 'axios';

jest.mock('axios');

describe('APIClient', () => {
  it('should make GET request', async () => {
    const mockData = { message: 'success' };
    (axios.create as jest.Mock).mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: mockData }),
      interceptors: {
        request: { use: jest.fn() },
        response: { use: jest.fn() },
      },
    });

    const client = new APIClient({ baseURL: 'http://test' });
    const result = await client.get('/test');
    
    expect(result).toEqual(mockData);
  });
});
```
