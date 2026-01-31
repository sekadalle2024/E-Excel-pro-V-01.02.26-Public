# Design Document

## Overview

The AI Financial Modeler is a full-stack Excel Add-in that combines a React-based taskpane UI with a Node.js/Express backend powered by LangGraph. The system enables financial analysts to create sophisticated models (DCF, LBO, scenario analysis) through natural language conversation. The architecture follows a three-tier pattern:

1. **Presentation Layer**: React taskpane with Fluent UI components, WebSocket client for real-time streaming
2. **Business Logic Layer**: LangGraph workflow orchestrating AI agents, code generation, validation, and optimization
3. **Execution Layer**: Secure REPL engine that dynamically executes Office.js code within Excel's JavaScript runtime

The design prioritizes security (code sanitization, CSP headers), performance (single context.sync() per operation, Redis caching), and developer experience (hot-reload, TypeScript strict mode, comprehensive error handling).

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Excel Desktop"
        A[Excel Application]
        B[Office.js Runtime]
        C[Taskpane WebView]
    end
    
    subgraph "Frontend - React SPA"
        D[Chat Interface]
        E[Code Preview]
        F[Model Viewer]
        G[WebSocket Client]
    end
    
    subgraph "Backend - Node.js/Express"
        H[API Gateway]
        I[LangGraph Workflow]
        J[LLM Service]
        K[Validation Service]
        L[Cache Layer - Redis]
    end
    
    subgraph "LangGraph Agents"
        M[Analyzer Node]
        N[Code Generator Node]
        O[Validator Node]
        P[Optimizer Node]
    end
    
    C --> D
    D --> G
    G <-->|WSS| H
    H --> I
    I --> M
    M --> N
    N --> O
    O -->|Valid| P
    O -->|Invalid| N
    P --> H
    I --> J
    I --> K
    H --> L
    D --> B
    B --> A
```

### Component Interaction Flow

1. User types financial request in Chat Interface
2. WebSocket Client sends message to API Gateway
3. API Gateway routes to LangGraph Workflow
4. Workflow executes through Analyzer → Code Generator → Validator → Optimizer nodes
5. Generated Office.js code returns to Frontend via WebSocket
6. Code Preview displays syntax-highlighted code
7. User approves, triggering REPL Engine execution
8. REPL Engine runs code via Office.js Runtime
9. Excel Application updates with financial model
10. Model Viewer displays summary of created ranges and metrics

### Technology Stack

**Frontend**
- React 18.2 with TypeScript 5.3
- Fluent UI v9 for Office-consistent design
- Vite 5.1 for build tooling and hot-reload
- Socket.io-client for WebSocket communication
- Zustand for state management
- Prism.js for syntax highlighting
- Recharts for data visualization

**Backend**
- Node.js with Express 4.18
- LangGraph 0.0.19 for agent orchestration
- LangChain OpenAI/Anthropic integrations
- Redis 4.6 for caching and session management
- Winston for structured logging
- Helmet for security headers
- Express-rate-limit for API throttling

**Office Integration**
- Office.js 1.1.91 for Excel API access
- Manifest XML for Add-in configuration
- HTTPS with self-signed certs for local dev

## Components and Interfaces

### Frontend Components

#### ChatContainer Component
age:**

**Target Coverage:** 80%+

**Components to Test:**
- SecurityValidator: All forbidden patterns, whitelist validation
- REPLEngine: Code execution, error handling, performance monitoring
- LangGraph nodes: Analyzer, CodeGenerator, Validator, Optimizer
- Financial calculation utilities: NPV, IRR, WACC formulas
- API route handlers: Request validation, error responses

**Example Test:**
```typescript
describe('SecurityValidator', () => {
  it('should reject code with eval pattern', () => {
    const validator = new SecurityValidator();
    const result = validator.validate('eval("malicious code")');
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('Forbidden pattern');
  });

  it('should accept valid Office.js code', () => {
    const code = `
      await Excel.run(async (context) => {
        const sheet = context.workbook.worksheets.getActiveWorksheet();
        await context.sync();
      });
    `;
    const result = validator.validate(code);
    expect(result.isValid).toBe(true);
  });
});
```

### Integration Tests

**Scope:**
- Complete LangGraph workflow execution with mocked LLM
- WebSocket message flow from frontend to backend
- Redis caching behavior
- Rate limiting enforcement

**Example Test:**
```typescript
describe('LangGraph Workflow', () => {
  it('should generate and validate DCF model code', async () => {
    const workflow = createFinancialWorkflow();
    const initialState = {
      messages: [{ role: 'user', content: 'Create a 5-year DCF model' }],
      userRequest: 'Create a 5-year DCF model',
      retryCount: 0,
    };

    const result = await workflow.invoke(initialState);

    expect(result.generatedCode).toContain('Excel.run');
    expect(result.validationResult.isValid).toBe(true);
    expect(result.optimizedCode).toBeDefined();
  });
});
```

### E2E Tests (Playwright)

**Scenarios:**
- User opens taskpane, types financial request, receives code, executes in Excel
- Error handling: Invalid request, network failure, Office.js error
- Multi-turn conversation with context preservation
- Code preview and approval workflow

**Example Test:**
```typescript
test('should create DCF model from chat', async ({ page }) => {
  await page.goto('https://localhost:3000/taskpane.html');
  
  // Wait for Office.js initialization
  await page.waitForSelector('[data-testid="chat-input"]');
  
  // Type financial request
  await page.fill('[data-testid="chat-input"]', 'Create a DCF model with 10% discount rate');
  await page.click('[data-testid="send-button"]');
  
  // Wait for code generation
  await page.waitForSelector('[data-testid="code-preview"]');
  
  // Approve and execute
  await page.click('[data-testid="execute-button"]');
  
  // Verify success message
  await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
});
```

### Performance Tests

**Metrics to Track:**
- LangGraph workflow latency (target: <2s p95)
- Office.js execution time (target: <500ms for 100 cells)
- WebSocket message latency (target: <100ms)
- Memory usage under load
- Cache hit rate (target: >60%)

## API Key Rotation Strategy (Google AI Studio)

### Problem Statement

Google AI Studio's Gemini 2.5 Flash model has a rate limit of 5 requests per minute per API key. To handle higher throughput and provide uninterrupted service, we implement a rotating key pool strategy.

### Key Pool Configuration

**Available Keys:**
```typescript
const GOOGLE_AI_KEYS = [
  'AIzaSyAb3D111bdTz2DKgPyVDOZw0vqyW0s1lOo', // Key A
  'AIzaSyA9C3D0nrXYRgUl2WsGGVNJTu_V04p4LaY', // Key B
  'AIzaSyALx5FD118mrtOooqMq8iSlfC9zShdk73w', // Key C
  'AIzaSyB-k8vApr1SV5V_FbzyVoCZAYln_tuMdQg', // Key D
  'AIzaSyA3VLsv11oFzOH9sxHWpBIT4-jsN58E5Jo', // Key E
  'AIzaSyBsLV61H04ZyoWik8S8fbX3Xa9vAoSVZwk', // Key F
  'AIzaSyAohL9EdU4CEY33X7YMdY0NZ_reCLLkeTI', // Key G
  'AIzaSyBMRVr2vmN50Yso6bnm-YKXYMXJQfXc85M', // Key H
];
```

**Theoretical Capacity:**
- 8 keys × 5 requests/minute = 40 requests/minute
- With rotation strategy: ~35-38 effective requests/minute (accounting for timing variance)

### Implementation Design

**Key Rotation Manager:**
```typescript
interface KeyUsageMetrics {
  keyId: string;
  requestCount: number;
  lastResetTime: number;
  isAvailable: boolean;
  errorCount: number;
}

class GoogleAIKeyRotator {
  private keys: string[];
  private usageMetrics: Map<string, KeyUsageMetrics>;
  private currentIndex: number = 0;
  private readonly MAX_REQUESTS_PER_MINUTE = 5;
  private readonly RESET_INTERVAL_MS = 60000; // 1 minute

  constructor(keys: string[]) {
    this.keys = keys;
    this.usageMetrics = new Map();
    
    // Initialize metrics for each key
    keys.forEach((key, index) => {
      this.usageMetrics.set(key, {
        keyId: `Key_${String.fromCharCode(65 + index)}`, // A, B, C...
        requestCount: 0,
        lastResetTime: Date.now(),
        isAvailable: true,
        errorCount: 0,
      });
    });

    // Start background reset timer
    this.startResetTimer();
  }

  /**
   * Get next available API key using round-robin with rate limit awareness
   */
  async getNextKey(): Promise<string> {
    const startTime = Date.now();
    const maxWaitTime = 5000; // 5 seconds max wait

    while (Date.now() - startTime < maxWaitTime) {
      // Try each key in rotation
      for (let i = 0; i < this.keys.length; i++) {
        const keyIndex = (this.currentIndex + i) % this.keys.length;
        const key = this.keys[keyIndex];
        const metrics = this.usageMetrics.get(key)!;

        // Reset counter if minute has passed
        if (Date.now() - metrics.lastResetTime >= this.RESET_INTERVAL_MS) {
          metrics.requestCount = 0;
          metrics.lastResetTime = Date.now();
          metrics.isAvailable = true;
        }

        // Check if key is available
        if (metrics.isAvailable && metrics.requestCount < this.MAX_REQUESTS_PER_MINUTE) {
          metrics.requestCount++;
          this.currentIndex = (keyIndex + 1) % this.keys.length;
          
          logger.debug('Selected API key', {
            keyId: metrics.keyId,
            requestCount: metrics.requestCount,
            remainingQuota: this.MAX_REQUESTS_PER_MINUTE - metrics.requestCount,
          });

          return key;
        }
      }

      // All keys exhausted, wait briefly and retry
      await this.sleep(200);
    }

    throw new Error('All API keys exhausted. Please try again later.');
  }

  /**
   * Mark key as failed (for circuit breaker pattern)
   */
  markKeyFailed(key: string): void {
    const metrics = this.usageMetrics.get(key);
    if (metrics) {
      metrics.errorCount++;
      
      // Disable key if too many errors
      if (metrics.errorCount >= 3) {
        metrics.isAvailable = false;
        logger.warn('API key disabled due to errors', {
          keyId: metrics.keyId,
          errorCount: metrics.errorCount,
        });

        // Re-enable after 5 minutes
        setTimeout(() => {
          metrics.isAvailable = true;
          metrics.errorCount = 0;
          logger.info('API key re-enabled', { keyId: metrics.keyId });
        }, 300000);
      }
    }
  }

  /**
   * Get current usage statistics
   */
  getUsageStats(): Record<string, any> {
    const stats: any = {};
    this.usageMetrics.forEach((metrics, key) => {
      stats[metrics.keyId] = {
        requestCount: metrics.requestCount,
        available: metrics.isAvailable,
        errorCount: metrics.errorCount,
        quotaRemaining: this.MAX_REQUESTS_PER_MINUTE - metrics.requestCount,
      };
    });
    return stats;
  }

  private startResetTimer(): void {
    setInterval(() => {
      this.usageMetrics.forEach((metrics) => {
        if (Date.now() - metrics.lastResetTime >= this.RESET_INTERVAL_MS) {
          metrics.requestCount = 0;
          metrics.lastResetTime = Date.now();
        }
      });
    }, 10000); // Check every 10 seconds
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### LLM Service Integration

**Updated LLMService with Key Rotation:**
```typescript
class LLMService {
  private keyRotator: GoogleAIKeyRotator;
  private geminiClient: GoogleGenerativeAI | null = null;

  constructor() {
    this.keyRotator = new GoogleAIKeyRotator(GOOGLE_AI_KEYS);
  }

  async generateCode(
    intent: FinancialIntent,
    context: string[],
    options?: GenerationOptions
  ): Promise<AsyncIterable<string>> {
    const apiKey = await this.keyRotator.getNextKey();
    
    try {
      // Initialize Gemini client with rotated key
      this.geminiClient = new GoogleGenerativeAI(apiKey);
      const model = this.geminiClient.getGenerativeModel({
        model: 'gemini-2.0-flash-exp',
      });

      const prompt = this.buildPrompt(intent, context);
      
      const result = await model.generateContentStream(prompt);
      
      // Return async iterable for streaming
      return this.streamResponse(result);
      
    } catch (error: any) {
      // Handle rate limit errors
      if (error.status === 429) {
        logger.warn('Rate limit hit, marking key as failed', { apiKey: apiKey.slice(0, 10) });
        this.keyRotator.markKeyFailed(apiKey);
        
        // Retry with next key
        return this.generateCode(intent, context, options);
      }
      
      throw error;
    }
  }

  private async *streamResponse(result: any): AsyncIterable<string> {
    for await (const chunk of result.stream) {
      const text = chunk.text();
      yield text;
    }
  }

  private buildPrompt(intent: FinancialIntent, context: string[]): string {
    return `${FINANCIAL_AGENT_SYSTEM_PROMPT}

Context:
${context.join('\n')}

User Request: ${intent.modelType} model with parameters: ${JSON.stringify(intent.parameters)}

Generate Office.js code following all constraints.`;
  }

  /**
   * Health check endpoint to monitor key pool status
   */
  getKeyPoolStatus(): any {
    return {
      totalKeys: GOOGLE_AI_KEYS.length,
      theoreticalCapacity: GOOGLE_AI_KEYS.length * 5,
      currentUsage: this.keyRotator.getUsageStats(),
    };
  }
}
```

### Monitoring and Observability

**Metrics to Track:**
```typescript
interface KeyPoolMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  rateLimitHits: number;
  averageKeyUtilization: number;
  keyRotations: number;
  averageWaitTime: number;
}
```

**Logging Strategy:**
- Log every key rotation with timestamp
- Alert when >80% of keys are at capacity
- Track rate limit errors per key
- Monitor key re-enablement after circuit breaker

**Dashboard Endpoint:**
```typescript
app.get('/api/admin/key-pool-status', (req, res) => {
  const status = llmService.getKeyPoolStatus();
  res.json({
    timestamp: new Date().toISOString(),
    keyPool: status,
    recommendations: generateRecommendations(status),
  });
});

function generateRecommendations(status: any): string[] {
  const recommendations: string[] = [];
  const utilization = Object.values(status.currentUsage)
    .filter((k: any) => k.available)
    .length / status.totalKeys;

  if (utilization < 0.5) {
    recommendations.push('Consider reducing key pool size to save costs');
  }
  if (utilization > 0.9) {
    recommendations.push('WARNING: Key pool near capacity. Consider adding more keys.');
  }

  return recommendations;
}
```

### Fallback Strategy

**If All Keys Exhausted:**
1. Return HTTP 503 Service Unavailable
2. Include Retry-After header with estimated wait time
3. Queue request in Redis for processing when capacity available
4. Send user-friendly message: "High demand detected. Your request is queued."

**Configuration:**
```typescript
interface FallbackConfig {
  enableQueueing: boolean;
  maxQueueSize: number;
  queueTTL: number; // seconds
  fallbackToOpenAI: boolean; // Use OpenAI if Google exhausted
}
```

## Security Considerations

### Content Security Policy

**Headers Configuration:**
```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://appsforoffice.microsoft.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://static2.sharepointonline.com"],
      connectSrc: ["'self'", "wss://localhost:3000", "https://generativelanguage.googleapis.com"],
      imgSrc: ["'self'", "data:", "https:"],
      fontSrc: ["'self'", "https://static2.sharepointonline.com"],
      frameSrc: ["'none'"],
    },
  },
}));
```

### Input Validation

**Zod Schemas:**
```typescript
const ChatMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  conversationId: z.string().uuid(),
  timestamp: z.date(),
});

const FinancialIntentSchema = z.object({
  modelType: z.enum(['dcf', 'lbo', 'scenario', 'sensitivity', 'custom']),
  parameters: z.record(z.any()),
  targetWorksheet: z.string().optional(),
  targetRange: z.string().regex(/^[A-Z]+[0-9]+:[A-Z]+[0-9]+$/).optional(),
});
```

### Authentication (Placeholder)

**JWT Token Structure:**
```typescript
interface JWTPayload {
  userId: string;
  email: string;
  permissions: string[];
  iat: number;
  exp: number;
}

// Middleware
const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};
```

## Performance Optimization

### Caching Strategy

**Redis Cache Layers:**

1. **LLM Response Cache**
   - Key: `llm:${hash(prompt)}`
   - TTL: 1 hour
   - Invalidation: Manual or on model update

2. **Code Validation Cache**
   - Key: `validation:${hash(code)}`
   - TTL: 24 hours
   - Invalidation: On SecurityValidator update

3. **Session Cache**
   - Key: `session:${sessionId}`
   - TTL: 30 minutes
   - Stores conversation context

**Implementation:**
```typescript
class CacheService {
  private redis: Redis;

  async getCachedResponse(prompt: string): Promise<string | null> {
    const key = `llm:${this.hashPrompt(prompt)}`;
    return await this.redis.get(key);
  }

  async cacheResponse(prompt: string, response: string): Promise<void> {
    const key = `llm:${this.hashPrompt(prompt)}`;
    await this.redis.setex(key, 3600, response);
  }

  private hashPrompt(prompt: string): string {
    return crypto.createHash('sha256').update(prompt).digest('hex');
  }
}
```

### Frontend Optimization

**Code Splitting:**
```typescript
// App.tsx
const ChatContainer = lazy(() => import('./components/Chat/ChatContainer'));
const ModelViewer = lazy(() => import('./components/Financial/ModelViewer'));

function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        <Route path="/" element={<ChatContainer />} />
        <Route path="/models" element={<ModelViewer />} />
      </Routes>
    </Suspense>
  );
}
```

**Virtualization:**
```typescript
import { FixedSizeList } from 'react-window';

function MessageList({ messages }: { messages: Message[] }) {
  return (
    <FixedSizeList
      height={600}
      itemCount={messages.length}
      itemSize={80}
      width="100%"
    >
      {({ index, style }) => (
        <div style={style}>
          <MessageItem message={messages[index]} />
        </div>
      )}
    </FixedSizeList>
  );
}
```

## Deployment Architecture

### Development Environment

**Docker Compose Setup:**
```yaml
version: '3.8'
services:
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    ports:
      - "3000:3000"
    volumes:
      - ./src/taskpane:/app/src/taskpane
    environment:
      - VITE_API_URL=https://localhost:3001

  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    ports:
      - "3001:3001"
    volumes:
      - ./src/server:/app/src/server
    environment:
      - REDIS_URL=redis://redis:6379
      - NODE_ENV=development
    depends_on:
      - redis

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
```

### Production Deployment

**Infrastructure:**
- Frontend: Azure Static Web Apps or AWS S3 + CloudFront
- Backend: Azure App Service or AWS ECS
- Redis: Azure Cache for Redis or AWS ElastiCache
- Monitoring: Application Insights or CloudWatch

**CI/CD Pipeline (GitHub Actions):**
```yaml
name: Deploy AI Financial Modeler

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run tests
        run: npm test -- --coverage
      - name: Check coverage threshold
        run: |
          if [ $(cat coverage/coverage-summary.json | jq '.total.lines.pct') -lt 80 ]; then
            echo "Coverage below 80%"
            exit 1
          fi

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Azure App Service
        uses: azure/webapps-deploy@v2
        with:
          app-name: ai-financial-modeler-api
          
  deploy-frontend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Build frontend
        run: npm run build
      - name: Deploy to Azure Static Web Apps
        uses: Azure/static-web-apps-deploy@v1
```

## Design Decisions and Rationale

### Why LangGraph Over LangChain Chains?

**Decision:** Use LangGraph StateGraph instead of simple LangChain chains

**Rationale:**
- **State Management**: Financial modeling requires maintaining complex state across multiple agent interactions
- **Conditional Logic**: Need to retry code generation based on validation results
- **Observability**: LangGraph provides better visibility into agent decision-making
- **Scalability**: Easier to add new nodes (e.g., cost optimizer, formula validator) without refactoring

### Why AsyncFunction Over eval()?

**Decision:** Use `new AsyncFunction()` for code execution instead of `eval()`

**Rationale:**
- **Scope Control**: AsyncFunction allows explicit control over global scope (only Excel/Office exposed)
- **Async Support**: Native async/await support required for Office.js
- **Security**: Slightly better than eval() as it doesn't access local scope
- **Performance**: Compiled once, can be cached

### Why Redis Over In-Memory Cache?

**Decision:** Use Redis for caching instead of Node.js in-memory cache

**Rationale:**
- **Persistence**: Cache survives server restarts
- **Scalability**: Supports horizontal scaling with multiple backend instances
- **TTL Management**: Built-in expiration handling
- **Session Storage**: Can store WebSocket session data across instances

### Why Fluent UI Over Material-UI?

**Decision:** Use Fluent UI v9 for React components

**Rationale:**
- **Office Consistency**: Matches Excel's native design language
- **Accessibility**: Built-in ARIA support and keyboard navigation
- **Performance**: Optimized for Office Add-in scenarios
- **Microsoft Support**: Better integration with Office.js ecosystem

### Why Gemini 2.5 Flash Over GPT-4?

**Decision:** Use Google's Gemini 2.5 Flash as primary LLM with key rotation

**Rationale:**
- **Cost**: Significantly cheaper than GPT-4 for high-volume requests
- **Speed**: Faster response times suitable for real-time chat
- **Code Generation**: Strong performance on code generation tasks
- **Fallback**: Can still use OpenAI as fallback if needed

## Future Enhancements

### Phase 2 Features (Post-MVP)

1. **Collaborative Editing**
   - Real-time multi-user model editing
   - Conflict resolution for simultaneous changes
   - User presence indicators

2. **Model Templates Library**
   - Pre-built DCF, LBO, 3-statement templates
   - Community-contributed models
   - Template versioning and sharing

3. **Advanced Visualizations**
   - Interactive charts using Recharts
   - Waterfall charts for cash flow analysis
   - Sensitivity tornado diagrams

4. **Excel Formula Learning**
   - Explain existing Excel formulas in natural language
   - Suggest optimizations for complex formulas
   - Convert formulas to Office.js code

5. **Audit Trail**
   - Track all model changes with timestamps
   - Rollback to previous versions
   - Export audit log for compliance

### Scalability Considerations

**Horizontal Scaling:**
- Stateless backend design allows multiple instances behind load balancer
- Redis for shared session state
- WebSocket sticky sessions via load balancer configuration

**Database Layer (Future):**
- PostgreSQL for persistent model storage
- Store conversation history, model metadata, user preferences
- Full-text search on model descriptions

**Monitoring:**
- Prometheus metrics for request rates, latencies, error rates
- Grafana dashboards for real-time monitoring
- Alert rules for key pool exhaustion, high error rates

## Conclusion

This design provides a production-ready architecture for an AI-powered Excel Add-in that rivals commercial solutions. The key innovations include:

1. **Secure REPL Engine** with comprehensive code sanitization
2. **LangGraph Workflow** with automatic retry and optimization
3. **Google AI Key Rotation** to handle rate limits transparently
4. **Performance-First** approach with single context.sync() pattern
5. **Enterprise Security** with CSP, input validation, and JWT auth

The system is designed to scale from prototype to production, with clear paths for horizontal scaling, monitoring, and feature expansion.
