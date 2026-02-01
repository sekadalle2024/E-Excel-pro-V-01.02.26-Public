# Implementation Plan

- [-] 1. Initialize project structure and configuration



  - Create root directory structure with all required folders
  - Initialize TypeScript configuration for both frontend and backend
  - Setup Git repository with .gitignore for node_modules, .env, build artifacts
  - _Requirements: All requirements depend on proper project setup_


- [x] 1.1 Create package.json with all dependencies and scripts

  - Define frontend dependencies (React, Office.js, Fluent UI, Socket.io-client, Zustand, Prism.js, Recharts)
  - Define backend dependencies (Express, LangGraph, LangChain, Zod, Redis, Winston, Socket.io)
  - Add dev dependencies (TypeScript, Vite, Nodemon, Jest, Playwright)
  - Configure npm scripts for dev, build, test, and sideload commands
  - _Requirements: 10.1, 10.2, 10.3_


- [x] 1.2 Create TypeScript configuration files

  - Write tsconfig.json for frontend with React JSX support and strict mode
  - Write tsconfig.json for backend with Node.js target and ES modules
  - Configure path aliases for clean imports (@/components, @/services, etc.)
  - _Requirements: 10.1_


- [x] 1.3 Create Vite configuration for frontend

  - Configure Vite with React plugin and HTTPS for local development
  - Setup proxy configuration for backend API calls
  - Configure build output directory and asset handling
  - Add environment variable support for API URLs
  - _Requirements: 10.1, 10.5, 9.1_


- [x] 1.4 Create environment configuration files





  - Write .env.example with all required environment variables (API keys placeholder, Redis URL, JWT secret)
  - Document each environment variable with comments
  - Add .env to .gitignore


  - _Requirements: 9.5_
-

- [x] 2. Implement Office Add-in manifest







  - Create manifest.xml with proper Office Add-in configuration
  - Define ReadWriteDocument permissions for Excel API access
  - Configure AppDomains for localhost:3000 and production URLs
  - Set taskpane source URL and default dimensions
  - Add display name, description, and provider information
  - _Requirements: 9.4_

- [x] 3. Create shared TypeScript types and constants







  - Define chat message types (ChatMessage, Message, CodeBlock interfaces)
  - Define Excel types (ExecutionResult, WorksheetInfo, WorkbookSnapshot)
  - Define financial types (FinancialIntent, FinancialModel, FormulaDefinition)
  - Define agent types (AgentState, WorkflowState, ValidationResult)
  - _Requirements: 1.1, 2.1, 3.1_




- [x] 3.1 Create constants for prompts and errors

  - Write FINANCIAL_AGENT_SYSTEM_PROMPT with Office.js best practices and financial modeling expertise
  - Define error code constants and user-friendly error messages
  - Create Office.js API whitelist constants
  - Define forbidden code patterns for security validation
  - _Requirements: 3.1, 2.2, 8.1_

- [x] 3.2 Create utility functions for validation and formatting


  - Implement Zod schemas for ChatMessage, FinancialIntent validation
  - Write range address validator using regex
  - Create number formatting utilities for financial display
  - Implement code hash function for caching
  - _Requirements: 9.5, 2.1_

- [x] 4. Implement Security Validator





  - Create SecurityValidator class with forbidden pattern detection
  - Implement validateCode method checking eval, Function, require, import patterns
  - Add Office.js API whitelist validation
  - Implement context.sync() count checker (max 2 per script)
  - Add Excel.run() wrapper requirement validation
  - Return structured ValidationResult with isValid flag and error messages
  - _Requirements: 2.2, 2.3_

- [ ]* 4.1 Write unit tests for SecurityValidator
  - Test rejection of eval, Function constructor, require, import patterns
  - Test acceptance of valid Office.js code with Excel.run wrapper
  - Test context.sync() count validation
  - Test whitelist enforcement for allowed globals
  - _Requirements: 2.2, 11.1_

- [x] 5. Implement REPL Engine (ExcelExecutor)



  - Create REPLEngine class in src/logic/ExcelExecutor.ts
  - Implement runDynamicScript method using AsyncFunction with Excel and Office globals
  - Add try/catch for OfficeExtension.Error handling
  - Implement handleOfficeError method mapping error codes to user messages
  - Add performance monitoring with execution time tracking
  - Return ExecutionResult with success, executionTime, affectedRanges, and error details
  - _Requirements: 2.3, 2.4, 2.5, 8.1_

- [x] 5.1 Write unit tests for REPL Engine
















  - Test successful code execution with valid Office.js script
  - Test error handling for OfficeExtension.Error exceptions
  - Test performance monitoring and execution time tracking
  - Test security integration with SecurityValidator
  - _Requirements: 2.3, 2.5, 11.1_

- [x] 6. Implement Google AI Key Rotation Manager



  - Create GoogleAIKeyRotator class with key pool initialization
  - Implement getNextKey method with round-robin selection and rate limit awareness
  - Add usage metrics tracking (requestCount, lastResetTime, isAvailable, errorCount)
  - Implement automatic reset timer checking every 10 seconds
  - Add markKeyFailed method for circuit breaker pattern (disable after 3 errors, re-enable after 5 minutes)
  - Implement getUsageStats method returning current key pool status
  - Add sleep utility for waiting when all keys exhausted
  - _Requirements: 7.1, 7.2_

- [x] 6.1 Write unit tests for Key Rotation Manager







  - Test round-robin key selection logic
  - Test rate limit enforcement (5 requests per minute per key)
  - Test automatic reset after 60 seconds
  - Test circuit breaker activation and recovery
  - Test exhaustion handling when all keys at capacity
  - _Requirements: 7.1, 11.1_

- [x] 7. Implement LLM Service with key rotation



  - Create LLMService class integrating GoogleAIKeyRotator
  - Implement generateCode method with streaming support using Gemini 2.5 Flash
  - Add retry logic for rate limit errors (429 status)
  - Implement buildPrompt method combining system prompt, context, and user intent
  - Add streamResponse async generator for chunk-by-chunk streaming
  - Implement analyzeRequest method for extracting FinancialIntent from natural language
  - Add getKeyPoolStatus method for monitoring endpoint
  - _Requirements: 3.1, 7.1, 7.3_

- [ ]* 7.1 Write integration tests for LLM Service
  - Test code generation with mocked Gemini API responses
  - Test key rotation on rate limit errors
  - Test streaming response handling
  - Test intent extraction from user messages
  - _Requirements: 3.1, 11.2_

- [x] 8. Implement LangGraph workflow nodes




  - Create analyzerNode extracting FinancialIntent from user messages
  - Create codeGeneratorNode calling LLMService to generate Office.js code
  - Create validatorNode running SecurityValidator on generated code
  - Create optimizerNode consolidating context.sync() calls and optimizing range operations
  - Each node should update AgentState and return modified state
  - Add error handling and logging in each node
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 8.1 Implement conditional edge logic


  - Create shouldRetry function checking validationResult and retryCount
  - Route to optimizer if validation passes
  - Route back to codeGenerator if validation fails and retryCount < 3
  - Route to error_handler if max retries exceeded
  - _Requirements: 3.4_

- [x] 8.2 Create LangGraph StateGraph workflow


  - Initialize StateGraph with AgentState channels (messages, generatedCode, validationStatus, retryCount)
  - Add all nodes (analyzer, codeGenerator, validator, optimizer)
  - Define edges: analyzer → codeGenerator, codeGenerator → validator
  - Add conditional edges from validator using shouldRetry function
  - Compile workflow and export for use in API routes
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 8.3 Write integration tests for LangGraph workflow








  - Test complete workflow execution with mocked LLM responses
  - Test retry logic when validation fails
  - Test max retry limit enforcement
  - Test state transitions between nodes
  - Test error handling in workflow
  - _Requirements: 3.1, 11.2_

- [x] 9. Implement backend services and middleware





  - Create CacheService class with Redis client for LLM response caching
  - Implement getCachedResponse and cacheResponse methods with 1-hour TTL
  - Add code validation result caching with 24-hour TTL
  - Create session cache methods with 30-minute TTL
  - _Requirements: 7.3, 7.4_

- [x] 9.1 Create authentication middleware


  - Implement authenticateJWT middleware extracting and verifying JWT tokens
  - Add JWT payload interface with userId, email, permissions
  - Return 401 for missing tokens, 403 for invalid tokens
  - Attach decoded user to request object
  - _Requirements: 9.5_


- [x] 9.2 Create rate limiting middleware

  - Configure express-rate-limit with 100 requests per minute per user
  - Add rate limit headers to responses
  - Return 429 status with Retry-After header when exceeded
  - _Requirements: 7.1, 7.2_


- [x] 9.3 Create error handling middleware

  - Implement global error handler catching all unhandled errors
  - Map error types to appropriate HTTP status codes
  - Return structured error responses with code, message, and details
  - Log errors with Winston including stack traces and context
  - _Requirements: 8.3_

- [x] 9.4 Create security middleware with Helmet


  - Configure Helmet with Content-Security-Policy headers
  - Set script-src, style-src, connect-src directives for Office Add-in compatibility
  - Add CORS configuration for frontend origin
  - _Requirements: 9.3_

- [x] 10. Implement backend API routes





  - Create POST /api/chat endpoint accepting ChatMessage and returning streaming response
  - Integrate LangGraph workflow invocation in chat route
  - Add WebSocket support for real-time message streaming
  - Create GET /api/health endpoint for health checks
  - Create GET /api/admin/key-pool-status endpoint for monitoring
  - Apply authentication, rate limiting, and error handling middleware to all routes
  - _Requirements: 1.1, 7.1, 8.3_


- [x]* 10.1 Write integration tests for API routes






  - Test chat endpoint with valid and invalid requests
  - Test WebSocket connection and message streaming
  - Test rate limiting enforcement
  - Test authentication requirement
  - Test error responses for various failure scenarios
  - _Requirements: 11.2_

- [-] 11. Create Express server with Socket.io



  - Initialize Express app with JSON body parser and middleware stack
  - Configure Socket.io server for WebSocket connections
  - Implement connection handler with authentication
  - Add message event handler invoking LangGraph workflow
  - Stream workflow responses back to client via Socket.io
  - Add disconnect handler for cleanup
  - Configure HTTPS server with self-signed certificates for development
  - _Requirements: 1.1, 9.1, 10.1_

- [x] 12. Implement frontend Office.js hooks





  - Create useOfficeContext hook detecting Office.js initialization
  - Check if running in Excel host using Office.onReady
  - Return isReady flag and Excel context object
  - Handle initialization errors gracefully
  - _Requirements: 1.1, 6.1_

- [x] 12.1 Create useExcelExecutor hook


  - Initialize REPLEngine instance
  - Provide executeCode function wrapping REPLEngine.runDynamicScript
  - Add loading state management during execution
  - Handle execution errors and return user-friendly messages
  - Track execution history for debugging
  - _Requirements: 2.3, 2.5, 6.1_

- [x] 12.2 Create useChat hook


  - Manage WebSocket connection to backend
  - Provide sendMessage function for user input
  - Handle incoming messages and update state
  - Manage message streaming status (pending, streaming, complete)
  - Implement reconnection logic on disconnect
  - _Requirements: 1.1, 1.2, 6.1_

- [x] 13. Implement frontend services





  - Create apiClient service with Axios for REST API calls
  - Configure base URL from environment variables
  - Add request/response interceptors for authentication tokens
  - Implement error handling and retry logic
  - _Requirements: 1.1, 8.2_


- [x] 13.1 Create WebSocket client service

  - Initialize Socket.io client connecting to backend
  - Implement connect, disconnect, and message event handlers
  - Add reconnection configuration with exponential backoff
  - Provide typed event emitters for type safety
  - _Requirements: 1.1, 8.2_

- [-] 14. Implement Chat UI components



  - Create ChatContainer component orchestrating chat layout
  - Integrate useChat and useExcelExecutor hooks
  - Manage message list state and WebSocket connection
  - Handle code execution approval workflow
  - _Requirements: 1.1, 6.1, 6.2_

- [x] 14.1 Create MessageList component with virtualization


  - Use react-window FixedSizeList for rendering large message lists
  - Implement MessageItem component for individual messages
  - Add role-based styling (user vs assistant messages)
  - Display timestamps and status indicators
  - _Requirements: 6.2_


- [x] 14.2 Create InputBox component

  - Implement textarea with auto-resize functionality
  - Add debouncing for input events (300ms)
  - Provide send button with loading state
  - Handle Enter key for sending (Shift+Enter for new line)
  - Disable input when Office.js not ready
  - _Requirements: 1.1, 6.4_


- [x] 14.3 Create CodePreview component

  - Display generated Office.js code with Prism.js syntax highlighting
  - Add copy-to-clipboard button
  - Provide execute and cancel buttons
  - Show execution status (pending, running, success, error)
  - Display execution results and affected ranges
  - _Requirements: 1.5, 6.3_

- [x] 15. Implement Financial UI components



  - Create ModelViewer component displaying created financial models
  - Show model metadata (name, type, created date, worksheet)
  - List affected ranges and formulas
  - Add navigation to specific ranges in Excel
  - _Requirements: 1.5_



- [x] 15.1 Create MetricsPanel component
  - Display calculated financial metrics (NPV, IRR, WACC)
  - Format numbers with proper currency and percentage formatting
  - Add tooltips explaining each metric
  - Update in real-time when Excel data changes
  - _Requirements: 4.5_



- [x] 15.2 Create ChartRenderer component

  - Use Recharts to visualize financial data
  - Support line charts for projections, bar charts for comparisons
  - Add interactive tooltips and legends
  - Fetch data from Excel ranges via Office.js
  - _Requirements: 1.5_

- [x] 16. Implement shared UI components





  - Create LoadingSpinner component using Fluent UI Spinner
  - Add size variants (small, medium, large)
  - Support custom labels and positioning

  - _Requirements: 6.1_

- [x] 16.1 Create ErrorBoundary component

  - Implement React error boundary catching component errors
  - Display fallback UI with error message and retry button
  - Log errors to console and backend
  - Prevent full app crashes
  - _Requirements: 8.4_

- [x] 17. Create main App component





  - Setup React Router for navigation (if needed)
  - Implement lazy loading for Chat and Model Viewer routes
  - Add Suspense with LoadingSpinner fallback
  - Wrap app in ErrorBoundary
  - Initialize Fluent UI theme provider

  - _Requirements: 6.1, 10.3_

- [x] 17.1 Create taskpane HTML entry point

  - Write taskpane.html with Office.js script reference
  - Add root div for React mounting
  - Include meta tags for viewport and charset
  - Reference bundled CSS and JavaScript
  - _Requirements: 1.1_


- [x] 17.2 Create index.tsx React entry point

  - Import Office.js and wait for initialization
  - Mount React app to root element
  - Add strict mode wrapper
  - Initialize global error handlers
  - _Requirements: 1.1_

- [x] 18. Implement financial modeling tools





  - Create excelTools with functions for creating ranges, setting formulas, formatting cells
  - Implement createDCFModel function generating DCF table structure
  - Add createScenarioTable function with data validation dropdowns
  - Implement formatFinancialRange function with borders, number formats, auto-fit

  - _Requirements: 4.1, 4.5, 5.1_

- [x] 18.1 Create financial calculation utilities

  - Implement NPV calculation using Excel XNPV formula
  - Add IRR calculation using Excel XIRR formula
  - Create WACC calculator with custom formula
  - Implement scenario parameter linking logic
  - _Requirements: 4.2, 4.3, 4.4, 5.3_

- [x] 19. Setup development environment






  - Create Docker Compose configuration with frontend, backend, and Redis services
  - Configure volume mounts for hot-reload


  - Setup environment variable passing
  - Add health checks for all services
  - _Requirements: 10.1, 10.2_



- [x] 19.1 Generate self-signed HTTPS certificates


  - Create SSL certificate for localhost development
  - Configure Vite to use HTTPS with generated certificates
  - Add certificate to trusted roots (documented in README)
  - _Requirements: 9.1_



- [ ] 19.2 Create development startup scripts
  - Write npm script to start Docker Compose
  - Add script to sideload manifest in Excel

  - Create script to clear Redis cache
  - Add script to view logs from all services
  - _Requirements: 10.5_

- [x] 20. Implement logging and monitoring


  - Configure Winston logger with file and console transports

  - Add structured logging with context (userId, requestId, timestamp)
  - Implement log levels (error, warn, info, debug)
  - Create log rotation policy
  - _Requirements: 8.3_

- [x] 20.1 Add performance monitoring

  - Track LangGraph workflow latency (p50, p95, p99)
  - Monitor Office.js execution time
  - Track WebSocket message latency
  - Log key pool utilization metrics
  - Alert when performance degrades below targets
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 21. Write comprehensive README documentation





  - Document project overview and architecture
  - Add setup instructions for development environment
  - Provide API documentation for backend endpoints
  - Document environment variables and configuration
  - Add troubleshooting guide for common issues
  - Include examples of financial modeling requests
  - _Requirements: All requirements_

- [x] 22. Create example financial models







  - Write example DCF model request and expected output
  - Create LBO model example with debt schedule
  - Add scenario analysis example with multiple variables
  - Document sensitivity analysis use case
  - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2, 5.3_


- [x]* 23. Setup end-to-end testing with Playwright





  - Configure Playwright for Excel Add-in testing
  - Write test for complete user flow: open taskpane, send message, approve code, verify Excel changes
  - Add test for error handling scenarios
  - Test multi-turn conversation with context
  - Test code preview and execution workflow
  - _Requirements: 11.3_

- [ ]* 24. Implement CI/CD pipeline
  - Create GitHub Actions workflow for running tests on push
  - Add coverage reporting and threshold enforcement (80%)
  - Configure deployment to Azure App Service for backend
  - Setup deployment to Azure Static Web Apps for frontend
  - Add environment-specific configuration
  - _Requirements: 11.4_

- [x] 25. Performance optimization pass





  - Implement Redis caching for LLM responses
  - Add code validation result caching
  - Optimize bundle size with code splitting
  - Add compression middleware for API responses
  - Implement request deduplication for identical prompts
  - _Requirements: 7.3, 7.4, 10.3, 12.1_

- [ ] 26. Security hardening
  - Audit all dependencies for vulnerabilities
  - Implement rate limiting per user and per IP
  - Add request size limits to prevent DoS
  - Validate all user inputs with Zod schemas
  - Test CSP headers in production environment
  - Conduct penetration testing on code execution engine
  - _Requirements: 2.2, 7.1, 9.3, 9.5_

- [x] 27. Final integration and testing





  - Test complete workflow end-to-end in Excel desktop
  - Verify all financial models generate correctly
  - Test error handling for all failure scenarios
  - Validate performance meets targets (<2s LangGraph, <500ms Excel execution)
  - Test key rotation under load
  - Verify cache hit rates meet targets (>60%)
  - _Requirements: All requirements_
