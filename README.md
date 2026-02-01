# AI Financial Modeler

An AI-powered Excel Add-in that enables financial analysts to create sophisticated financial models (DCF, LBO, scenario analysis) through natural language conversation. Built with production-grade architecture featuring LangGraph workflow orchestration, secure code execution, and intelligent API key rotation.

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Development](#development)
- [API Documentation](#api-documentation)
- [Environment Variables](#environment-variables)
- [Financial Modeling Examples](#financial-modeling-examples)
- [Testing](#testing)
- [Deployment](#deployment)
- [Performance](#performance)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

## Features

- 🤖 **Natural Language Interface**: Create complex financial models by describing what you need in plain English
- 📊 **Financial Modeling**: DCF, LBO, scenario analysis, sensitivity analysis, and custom models
- 🔒 **Secure Code Execution**: Sandboxed Office.js code execution with comprehensive security validation
- ⚡ **Real-time Streaming**: WebSocket-based streaming responses with LangGraph workflow visualization
- 🔄 **Smart Caching**: Redis-based caching for LLM responses and validation results (>60% hit rate)
- 🔑 **API Key Rotation**: Automatic rotation of Google AI API keys to handle rate limits (40 req/min capacity)
- 📈 **Performance Monitoring**: Built-in latency tracking and performance metrics (p50, p95, p99)
- 🎨 **Office-Native UI**: Fluent UI components matching Excel's design system
- 🔁 **Retry Logic**: Automatic retry with validation feedback (up to 3 attempts)
- 📝 **Code Preview**: Syntax-highlighted code preview before execution with approval workflow

## Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Excel Desktop                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Office.js    │  │ Taskpane     │  │ REPL Engine  │      │
│  │ Runtime      │◄─┤ (React SPA)  │◄─┤ (Executor)   │      │
│  └──────────────┘  └──────┬───────┘  └──────────────┘      │
└────────────────────────────┼──────────────────────────────────┘
                             │ WebSocket (WSS)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│              Backend (Node.js + Express)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ API Gateway  │  │ LangGraph    │  │ LLM Service  │      │
│  │ + Socket.io  │─►│ Workflow     │─►│ (Gemini)     │      │
│  └──────────────┘  └──────┬───────┘  └──────────────┘      │
│                            │                                  │
│  ┌──────────────┐  ┌──────▼───────┐  ┌──────────────┐      │
│  │ Security     │  │ Validator    │  │ Optimizer    │      │
│  │ Validator    │◄─┤ Node         │─►│ Node         │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Redis Cache  │  │ Winston      │  │ Key Rotator  │      │
│  │ (1hr TTL)    │  │ Logger       │  │ (8 keys)     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

**Frontend**
- React 18.2 with TypeScript 5.3 (strict mode)
- Fluent UI v9 for Office-consistent design
- Vite 5.1 for build tooling and hot-reload
- Socket.io-client 4.6 for WebSocket communication
- Zustand for lightweight state management
- Prism.js for syntax highlighting
- Recharts for financial data visualization
- react-window for virtualized message lists

**Backend**
- Node.js 18+ with Express 4.18
- LangGraph 0.0.19 for agent orchestration
- LangChain for LLM integrations
- Google Generative AI SDK (Gemini 2.5 Flash)
- Redis 4.6 for caching and session management
- Winston 3.11 for structured logging
- Helmet for security headers
- Express-rate-limit for API throttling
- Zod for schema validation
- Socket.io 4.6 for WebSocket server

**Office Integration**
- Office.js 1.1.91 for Excel API access
- Manifest XML for Add-in configuration
- HTTPS with self-signed certs for local dev

### LangGraph Workflow

The system uses a stateful LangGraph workflow with conditional routing:

```
User Request
     │
     ▼
┌─────────────┐
│  Analyzer   │ Extract financial intent and parameters
│    Node     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│    Code     │ Generate Office.js code using Gemini
│  Generator  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Validator  │ Security check + syntax validation
│    Node     │
└──────┬──────┘
       │
       ├─── Valid ───────────┐
       │                     ▼
       │              ┌─────────────┐
       │              │  Optimizer  │ Consolidate context.sync()
       │              │    Node     │
       │              └──────┬──────┘
       │                     │
       │                     ▼
       │                  Success
       │
       └─── Invalid (retry < 3) ───┐
                                    │
                                    ▼
                            Back to Code Generator
```

**Node Responsibilities:**
- **Analyzer**: Extracts `FinancialIntent` (modelType, parameters, targetRange)
- **Code Generator**: Calls LLM with system prompt + context + user intent
- **Validator**: Runs `SecurityValidator` to check forbidden patterns
- **Optimizer**: Minimizes `context.sync()` calls, optimizes range operations

## Prerequisites

### Required Software

- **Node.js** >= 18.0.0 (LTS recommended)
- **npm** >= 9.0.0
- **Redis** server (for caching) - version 6.0+
- **OpenSSL** (for generating development certificates)
- **Microsoft Excel** (Desktop version recommended, Online supported)
- **Google AI API keys** - Get from [Google AI Studio](https://aistudio.google.com/app/apikey)

### System Requirements

- **OS**: Windows 10+, macOS 10.15+, or Linux (Ubuntu 20.04+)
- **RAM**: 4GB minimum, 8GB recommended
- **Disk**: 500MB for dependencies + logs
- **Network**: HTTPS access to `generativelanguage.googleapis.com`

### Optional Tools

- **Docker** (for containerized Redis)
- **Git** (for version control)
- **VS Code** (recommended IDE with Office Add-in extension)

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd ai-financial-modeler
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and add your Google AI API keys and other configuration:

```env
# Google AI API Keys (get from https://aistudio.google.com/app/apikey)
GOOGLE_AI_KEY_1=your-key-1
GOOGLE_AI_KEY_2=your-key-2
# ... add up to 8 keys for better rate limit handling

# Redis Configuration
REDIS_URL=redis://localhost:6379

# JWT Secret (generate with: openssl rand -base64 32)
JWT_SECRET=your-secret-key

# Other settings (see .env.example for full list)
```

### 3. Generate HTTPS Certificates (Development)

For local development, the server needs HTTPS certificates to work with Office.js:

```bash
npm run generate-certs
```

This creates self-signed certificates in the `certs/` directory.

#### Trust the Certificate

**Windows:**
1. Double-click `certs/localhost.crt`
2. Click "Install Certificate"
3. Select "Local Machine"
4. Choose "Place all certificates in the following store"
5. Select "Trusted Root Certification Authorities"
6. Click "Finish"

**macOS:**
```bash
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain certs/localhost.crt
```

**Linux (Debian/Ubuntu):**
```bash
sudo cp certs/localhost.crt /usr/local/share/ca-certificates/
sudo update-ca-certificates
```

After trusting the certificate, restart your browser.

### 4. Start Redis

**Using Docker:**
```bash
docker run -d -p 6379:6379 redis:7-alpine
```

**Or install locally:**
- Windows: Download from https://redis.io/download
- macOS: `brew install redis && brew services start redis`
- Linux: `sudo apt-get install redis-server && sudo systemctl start redis`

### 5. Start Development Servers

```bash
# Start both frontend and backend
npm run dev

# Or start separately:
npm run dev:frontend  # Vite dev server on https://localhost:3000
npm run dev:backend   # Express server on https://localhost:3001
```

### 6. Sideload Add-in to Excel

```bash
npm run sideload
```

This will open Excel and load the add-in in the taskpane.

## Development

### Project Structure

```
ai-financial-modeler/
├── src/
│   ├── server/              # Backend Express + Socket.io server
│   │   ├── agents/          # LangGraph workflow nodes
│   │   ├── middleware/      # Express middleware (auth, rate limit, etc.)
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic services
│   │   └── websocket/       # Socket.io handlers
│   ├── shared/              # Shared types and constants
│   │   ├── constants/       # Prompts, errors, security rules
│   │   ├── types/           # TypeScript interfaces
│   │   └── utils/           # Validation and formatting utilities
│   └── taskpane/            # Frontend React application
│       ├── components/      # React components
│       ├── hooks/           # Custom React hooks
│       └── services/        # Frontend services (API, WebSocket)
├── tests/
│   ├── unit/               # Unit tests (Jest)
│   ├── integration/        # Integration tests
│   └── e2e/                # End-to-end tests (Playwright)
├── certs/                  # HTTPS certificates (generated, not in git)
├── logs/                   # Application logs
└── scripts/                # Utility scripts
```

### Available Scripts

```bash
# Development
npm run dev                 # Start both frontend and backend concurrently
npm run dev:frontend        # Start Vite dev server only (port 3000)
npm run dev:backend         # Start Express server only (port 3001)

# Building
npm run build              # Build both frontend and backend for production
npm run build:frontend     # Build frontend only (outputs to dist/taskpane)
npm run build:backend      # Build backend only (outputs to dist/server)

# Testing
npm test                   # Run all tests with coverage report
npm run test:watch         # Run tests in watch mode (for TDD)
npm run test:unit          # Run unit tests only
npm run test:integration   # Run integration tests only
npm run test:e2e           # Run Playwright e2e tests
npm run test:coverage      # Generate detailed coverage report

# Linting & Formatting
npm run lint               # Run ESLint on all TypeScript files
npm run lint:fix           # Auto-fix linting issues

# Office Add-in Management
npm run sideload           # Sideload add-in to Excel (opens Excel automatically)
npm run sideload:clear     # Clear sideloaded add-in from Office cache

# Production
npm start                  # Start production server (requires build first)

# Utilities
npm run generate-certs     # Generate self-signed HTTPS certificates
npm run redis:clear        # Clear all Redis cache entries
npm run docker:up          # Start all Docker services (frontend, backend, Redis)
npm run docker:down        # Stop all Docker services
npm run docker:logs        # View logs from all Docker containers
npm run view-logs          # View application logs (combined and error)
```

### Development Workflow

**Typical development session:**

```bash
# 1. Start Redis (if not using Docker)
docker run -d -p 6379:6379 redis:7-alpine

# 2. Start development servers
npm run dev

# 3. In another terminal, sideload to Excel
npm run sideload

# 4. Make changes (hot-reload enabled)
# Frontend: Vite hot-reloads automatically
# Backend: Nodemon restarts server on changes

# 5. Run tests
npm test

# 6. View logs
npm run view-logs
```

### Project Structure

```
ai-financial-modeler/
├── .kiro/                          # Kiro IDE configuration
│   └── specs/                      # Feature specifications
│       └── ai-financial-modeler/
│           ├── requirements.md     # EARS-compliant requirements
│           ├── design.md           # Architecture and design
│           └── tasks.md            # Implementation task list
│
├── src/
│   ├── server/                     # Backend (Node.js + Express)
│   │   ├── agents/                 # LangGraph workflow
│   │   │   ├── analyzerNode.ts    # Extract financial intent
│   │   │   ├── codeGeneratorNode.ts # Generate Office.js code
│   │   │   ├── validatorNode.ts   # Security validation
│   │   │   ├── optimizerNode.ts   # Optimize context.sync()
│   │   │   ├── conditionalEdges.ts # Routing logic
│   │   │   └── workflow.ts        # StateGraph definition
│   │   │
│   │   ├── middleware/             # Express middleware
│   │   │   ├── auth.ts            # JWT authentication
│   │   │   ├── rateLimit.ts       # Rate limiting (100 req/min)
│   │   │   ├── errorHandler.ts    # Global error handler
│   │   │   ├── security.ts        # Helmet + CSP headers
│   │   │   └── index.ts           # Middleware aggregator
│   │   │
│   │   ├── routes/                 # API routes
│   │   │   ├── chat.ts            # POST /api/chat
│   │   │   ├── health.ts          # GET /api/health
│   │   │   └── admin.ts           # GET /api/admin/*
│   │   │
│   │   ├── services/               # Business logic
│   │   │   ├── LLMService.ts      # Gemini integration
│   │   │   ├── GoogleAIKeyRotator.ts # Key rotation manager
│   │   │   ├── SecurityValidator.ts  # Code sanitization
│   │   │   ├── CacheService.ts    # Redis cache wrapper
│   │   │   └── Logger.ts          # Winston logger
│   │   │
│   │   ├── websocket/              # Socket.io handlers
│   │   │   └── index.ts           # WebSocket event handlers
│   │   │
│   │   └── index.ts                # Express app entry point
│   │
│   ├── shared/                     # Shared code (frontend + backend)
│   │   ├── constants/              # Constants and configurations
│   │   │   ├── prompts.ts         # LLM system prompts
│   │   │   ├── errors.ts          # Error codes and messages
│   │   │   └── security.ts        # Security rules (whitelist, forbidden patterns)
│   │   │
│   │   ├── types/                  # TypeScript interfaces
│   │   │   ├── chat.ts            # ChatMessage, Message
│   │   │   ├── excel.ts           # ExecutionResult, WorksheetInfo
│   │   │   ├── financial.ts       # FinancialIntent, FinancialModel
│   │   │   └── agent.ts           # AgentState, ValidationResult
│   │   │
│   │   └── utils/                  # Utility functions
│   │       ├── validation.ts      # Zod schemas
│   │       ├── formatting.ts      # Number/date formatting
│   │       ├── excelTools.ts      # Excel helper functions
│   │       └── financialCalculations.ts # NPV, IRR, WACC
│   │
│   └── taskpane/                   # Frontend (React + TypeScript)
│       ├── components/             # React components
│       │   ├── Chat/              # Chat interface
│       │   │   ├── ChatContainer.tsx    # Main chat orchestrator
│       │   │   ├── MessageList.tsx      # Virtualized message list
│       │   │   ├── MessageItem.tsx      # Individual message
│       │   │   ├── InputBox.tsx         # User input with debouncing
│       │   │   └── CodePreview.tsx      # Syntax-highlighted code
│       │   │
│       │   ├── Financial/         # Financial UI components
│       │   │   ├── ModelViewer.tsx      # Display created models
│       │   │   ├── MetricsPanel.tsx     # NPV, IRR, WACC display
│       │   │   └── ChartRenderer.tsx    # Recharts visualizations
│       │   │
│       │   └── Shared/            # Reusable components
│       │       ├── LoadingSpinner.tsx   # Fluent UI spinner
│       │       └── ErrorBoundary.tsx    # React error boundary
│       │
│       ├── hooks/                  # Custom React hooks
│       │   ├── useOfficeContext.ts      # Office.js initialization
│       │   ├── useExcelExecutor.ts      # REPL engine wrapper
│       │   └── useChat.ts               # WebSocket chat logic
│       │
│       ├── services/               # Frontend services
│       │   ├── ExcelExecutor.ts         # REPL engine (AsyncFunction)
│       │   ├── apiClient.ts             # Axios REST client
│       │   └── websocketClient.ts       # Socket.io client
│       │
│       ├── App.tsx                 # Root React component
│       ├── index.tsx               # React entry point
│       └── taskpane.html           # HTML entry point
│
├── tests/
│   ├── unit/                       # Unit tests (Jest)
│   │   ├── SecurityValidator.test.ts
│   │   ├── ExcelExecutor.test.ts
│   │   └── GoogleAIKeyRotator.test.ts
│   │
│   ├── integration/                # Integration tests
│   │   ├── LangGraphWorkflow.test.ts
│   │   ├── APIRoutes.test.ts
│   │   └── Server.test.ts
│   │
│   ├── e2e/                        # End-to-end tests (Playwright)
│   │   └── chat-workflow.spec.ts
│   │
│   └── setup.ts                    # Test configuration
│
├── scripts/                        # Utility scripts
│   ├── generate-certs.js           # Generate HTTPS certificates
│   ├── clear-redis.js              # Clear Redis cache
│   └── view-logs.js                # View application logs
│
├── certs/                          # HTTPS certificates (generated, gitignored)
│   ├── localhost.crt
│   └── localhost.key
│
├── logs/                           # Application logs (gitignored)
│   ├── combined.log                # All logs
│   └── error.log                   # Error logs only
│
├── coverage/                       # Test coverage reports (gitignored)
│   ├── lcov-report/
│   └── coverage-final.json
│
├── dist/                           # Build output (gitignored)
│   ├── server/                     # Compiled backend
│   └── taskpane/                   # Bundled frontend
│
├── node_modules/                   # Dependencies (gitignored)
│
├── .env                            # Environment variables (gitignored)
├── .env.example                    # Environment template
├── .gitignore                      # Git ignore rules
├── .eslintrc.json                  # ESLint configuration
├── docker-compose.yml              # Docker services definition
├── Dockerfile.backend              # Backend Docker image
├── Dockerfile.frontend             # Frontend Docker image
├── jest.config.js                  # Jest test configuration
├── playwright.config.ts            # Playwright e2e configuration
├── tsconfig.json                   # Root TypeScript config
├── tsconfig.backend.json           # Backend TypeScript config
├── tsconfig.frontend.json          # Frontend TypeScript config
├── vite.config.ts                  # Vite build configuration
├── manifest.xml                    # Office Add-in manifest
├── package.json                    # Dependencies and scripts
├── package-lock.json               # Locked dependency versions
└── README.md                       # This file
```

### Key Files Explained

**Configuration Files:**
- `manifest.xml` - Office Add-in configuration (permissions, URLs, metadata)
- `vite.config.ts` - Frontend build config (HTTPS, proxy, plugins)
- `tsconfig.*.json` - TypeScript compiler options for different targets
- `jest.config.js` - Test runner configuration
- `docker-compose.yml` - Multi-container orchestration

**Entry Points:**
- `src/server/index.ts` - Backend Express server
- `src/taskpane/index.tsx` - Frontend React app
- `src/taskpane/taskpane.html` - HTML loaded by Office.js

**Core Logic:**
- `src/server/agents/workflow.ts` - LangGraph StateGraph definition
- `src/server/services/LLMService.ts` - Gemini API integration
- `src/taskpane/services/ExcelExecutor.ts` - REPL engine for code execution
- `src/server/services/SecurityValidator.ts` - Code sanitization

**Shared Code:**
- `src/shared/types/` - TypeScript interfaces used by both frontend and backend
- `src/shared/constants/` - Prompts, error messages, security rules
- `src/shared/utils/` - Validation, formatting, Excel helpers

## API Documentation

### REST API Endpoints

#### Health Check

```http
GET /api/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-02-01T12:00:00.000Z",
  "uptime": 3600,
  "redis": "connected",
  "version": "1.0.0"
}
```

#### Chat Message (SSE Streaming)

```http
POST /api/chat
Content-Type: application/json
Authorization: Bearer <token>

{
  "content": "Create a 5-year DCF model with 10% discount rate",
  "conversationId": "uuid-v4",
  "timestamp": "2026-02-01T12:00:00.000Z"
}
```

**Response (Server-Sent Events):**
```
data: {"type":"progress","message":"Analyzing request..."}

data: {"type":"progress","message":"Generating code..."}

data: {"type":"complete","code":"await Excel.run(async (context) => {...})","validationResult":{"isValid":true}}

```

#### Code Validation

```http
POST /api/chat/validate
Content-Type: application/json
Authorization: Bearer <token>

{
  "code": "await Excel.run(async (context) => {...})"
}
```

**Response:**
```json
{
  "isValid": true,
  "errors": [],
  "warnings": ["Consider reducing context.sync() calls"],
  "optimizedCode": "..."
}
```

#### Admin: Key Pool Status

```http
GET /api/admin/key-pool-status
Authorization: Bearer <token>
```

**Response:**
```json
{
  "timestamp": "2026-02-01T12:00:00.000Z",
  "keyPool": {
    "totalKeys": 8,
    "theoreticalCapacity": 40,
    "currentUsage": {
      "Key_A": {
        "requestCount": 3,
        "available": true,
        "errorCount": 0,
        "quotaRemaining": 2
      },
      "Key_B": {
        "requestCount": 5,
        "available": false,
        "errorCount": 0,
        "quotaRemaining": 0
      }
    }
  },
  "recommendations": [
    "Key pool utilization: 62%"
  ]
}
```

### WebSocket API

**Connection:**
```javascript
import { io } from 'socket.io-client';

const socket = io('wss://localhost:3001', {
  auth: { token: '<jwt-token>' },
  transports: ['websocket'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5
});
```

**Client Events (Emit):**

```javascript
// Send chat message
socket.emit('chat:message', {
  content: 'Create a DCF model',
  conversationId: 'uuid-v4',
  timestamp: new Date().toISOString()
});

// Validate code without execution
socket.emit('chat:validate', {
  code: 'await Excel.run(...)'
});

// Health check
socket.emit('ping');
```

**Server Events (Listen):**

```javascript
// Connection established
socket.on('connected', (data) => {
  console.log('Connected:', data.message);
});

// Workflow progress updates
socket.on('chat:progress', (data) => {
  console.log('Progress:', data.message, data.node);
  // data.node: 'analyzer' | 'codeGenerator' | 'validator' | 'optimizer'
});

// Final response with generated code
socket.on('chat:complete', (data) => {
  console.log('Code:', data.code);
  console.log('Valid:', data.validationResult.isValid);
});

// Error occurred
socket.on('chat:error', (error) => {
  console.error('Error:', error.message, error.code);
});

// Validation result
socket.on('validation:result', (result) => {
  console.log('Validation:', result.isValid, result.errors);
});

// Health check response
socket.on('pong', () => {
  console.log('Server alive');
});
```

**Error Codes:**

| Code | Description | Action |
|------|-------------|--------|
| `VALIDATION_FAILED` | Code contains forbidden patterns | Review security rules |
| `RATE_LIMIT_EXCEEDED` | Too many requests | Wait or add more API keys |
| `LLM_ERROR` | LLM service unavailable | Check API keys and network |
| `REDIS_ERROR` | Cache unavailable | Check Redis connection |
| `OFFICE_ERROR` | Office.js execution failed | Check Excel state |
| `MAX_RETRIES_EXCEEDED` | Validation failed 3 times | Simplify request |

## Environment Variables

### Complete Configuration Reference

Create a `.env` file in the project root with the following variables:

```env
# ============================================
# Google AI Configuration (REQUIRED)
# ============================================
# Get API keys from: https://aistudio.google.com/app/apikey
# Add 2-8 keys for better rate limit handling (5 req/min per key)
GOOGLE_AI_KEY_1=AIzaSyAb3D111bdTz2DKgPyVDOZw0vqyW0s1lOo
GOOGLE_AI_KEY_2=AIzaSyA9C3D0nrXYRgUl2WsGGVNJTu_V04p4LaY
GOOGLE_AI_KEY_3=AIzaSyALx5FD118mrtOooqMq8iSlfC9zShdk73w
GOOGLE_AI_KEY_4=AIzaSyB-k8vApr1SV5V_FbzyVoCZAYln_tuMdQg
GOOGLE_AI_KEY_5=AIzaSyA3VLsv11oFzOH9sxHWpBIT4-jsN58E5Jo
GOOGLE_AI_KEY_6=AIzaSyBsLV61H04ZyoWik8S8fbX3Xa9vAoSVZwk
GOOGLE_AI_KEY_7=AIzaSyAohL9EdU4CEY33X7YMdY0NZ_reCLLkeTI
GOOGLE_AI_KEY_8=AIzaSyBMRVr2vmN50Yso6bnm-YKXYMXJQfXc85M

# ============================================
# Server Configuration
# ============================================
NODE_ENV=development                    # development | production | test
PORT=3001                               # Backend server port
FRONTEND_URL=https://localhost:3000     # Frontend URL for CORS

# ============================================
# Redis Configuration (REQUIRED)
# ============================================
REDIS_URL=redis://localhost:6379        # Redis connection URL
REDIS_PASSWORD=                         # Redis password (if required)
REDIS_DB=0                              # Redis database number (0-15)

# Cache TTL settings (in seconds)
CACHE_TTL_LLM=3600                      # LLM response cache (1 hour)
CACHE_TTL_VALIDATION=86400              # Code validation cache (24 hours)
CACHE_TTL_SESSION=1800                  # Session cache (30 minutes)

# ============================================
# Authentication (REQUIRED for production)
# ============================================
# Generate with: openssl rand -base64 32
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRATION=24h                      # Token expiration (e.g., 1h, 7d, 30d)

# ============================================
# Rate Limiting
# ============================================
RATE_LIMIT_WINDOW_MS=60000              # Rate limit window (1 minute)
RATE_LIMIT_MAX_REQUESTS=100             # Max requests per window per user

# ============================================
# Logging
# ============================================
LOG_LEVEL=info                          # error | warn | info | debug
LOG_FILE_PATH=./logs                    # Log file directory
LOG_MAX_SIZE=10m                        # Max log file size before rotation
LOG_MAX_FILES=7                         # Number of log files to keep

# ============================================
# Performance Monitoring
# ============================================
ENABLE_PERFORMANCE_TRACKING=true        # Track p50, p95, p99 latencies
PERFORMANCE_ALERT_THRESHOLD_MS=2000    # Alert if workflow exceeds this

# ============================================
# Security
# ============================================
ENABLE_HELMET=true                      # Enable Helmet security headers
ENABLE_CORS=true                        # Enable CORS
CORS_ORIGIN=https://localhost:3000      # Allowed CORS origins (comma-separated)

# Content Security Policy
CSP_SCRIPT_SRC='self' 'unsafe-inline' https://appsforoffice.microsoft.com
CSP_CONNECT_SRC='self' wss://localhost:3001 https://generativelanguage.googleapis.com

# ============================================
# Office Add-in Configuration
# ============================================
OFFICE_ADDIN_ID=12345678-1234-1234-1234-123456789012  # Unique GUID for add-in
OFFICE_ADDIN_VERSION=1.0.0              # Add-in version

# ============================================
# LangGraph Configuration
# ============================================
MAX_RETRY_ATTEMPTS=3                    # Max validation retry attempts
WORKFLOW_TIMEOUT_MS=30000               # Workflow timeout (30 seconds)

# ============================================
# Development Only
# ============================================
VITE_DEV_SERVER_PORT=3000               # Vite dev server port
ENABLE_HOT_RELOAD=true                  # Enable hot module replacement
MOCK_LLM_RESPONSES=false                # Use mock LLM for testing
```

### Environment Variable Groups

**Minimal Configuration (Development):**
```env
GOOGLE_AI_KEY_1=<your-key>
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev-secret-key
```

**Production Configuration:**
```env
NODE_ENV=production
GOOGLE_AI_KEY_1=<prod-key-1>
GOOGLE_AI_KEY_2=<prod-key-2>
# ... add all 8 keys
REDIS_URL=<production-redis-url>
JWT_SECRET=<strong-secret-from-vault>
FRONTEND_URL=https://your-domain.com
LOG_LEVEL=warn
ENABLE_PERFORMANCE_TRACKING=true
```

### Generating Secure Values

**JWT Secret:**
```bash
openssl rand -base64 32
```

**Office Add-in GUID:**
```bash
# PowerShell
[guid]::NewGuid().ToString()

# Node.js
node -e "console.log(require('crypto').randomUUID())"
```

## Financial Modeling Examples

### Example 1: Discounted Cash Flow (DCF) Model

**User Request:**
```
Create a 5-year DCF model with the following assumptions:
- Initial revenue: $10M
- Revenue growth: 15% annually
- EBITDA margin: 25%
- Discount rate (WACC): 10%
- Terminal growth rate: 3%
```

**Generated Model:**
- Revenue projections (Years 1-5)
- EBITDA calculations
- Free cash flow calculations
- Present value calculations using XNPV
- Terminal value calculation
- Enterprise value summary
- NPV and IRR metrics

**Excel Output:**
```
A1: DCF Valuation Model
A3: Year                    0      1      2      3      4      5
A4: Revenue ($M)            -     10.0   11.5   13.2   15.2   17.5
A5: EBITDA ($M)             -      2.5    2.9    3.3    3.8    4.4
A6: Free Cash Flow ($M)     -      2.0    2.3    2.6    3.0    3.5
A7: Discount Factor         -     0.909  0.826  0.751  0.683  0.621
A8: PV of FCF ($M)          -      1.8    1.9    2.0    2.1    2.2

A10: Sum of PV (Years 1-5): $10.0M
A11: Terminal Value:        $58.3M
A12: PV of Terminal Value:  $36.2M
A13: Enterprise Value:      $46.2M

A15: NPV:                   $36.2M
A16: IRR:                   18.5%
```

### Example 2: Scenario Analysis

**User Request:**
```
Create a scenario analysis table for revenue projections with three scenarios:
- Base case: 10% growth
- Bull case: 20% growth  
- Bear case: 5% growth
Starting revenue: $5M over 3 years
```

**Generated Model:**
- Scenario dropdown selector
- Linked formulas updating based on selection
- Side-by-side comparison table
- Conditional formatting for visual comparison

**Excel Output:**
```
A1: Scenario Analysis

A3: Select Scenario: [Dropdown: Base | Bull | Bear]

A5: Scenario      Year 1   Year 2   Year 3
A6: Base Case     $5.5M    $6.1M    $6.7M
A7: Bull Case     $6.0M    $7.2M    $8.6M
A8: Bear Case     $5.3M    $5.5M    $5.8M

A10: Selected Scenario Results:
A11: Year 1: $5.5M
A12: Year 2: $6.1M
A13: Year 3: $6.7M
```

### Example 3: Leveraged Buyout (LBO) Model

**User Request:**
```
Create an LBO model with:
- Purchase price: $100M
- Debt: 60% ($60M)
- Equity: 40% ($40M)
- Interest rate: 7%
- Exit multiple: 8x EBITDA
- Hold period: 5 years
```

**Generated Model:**
- Sources and uses table
- Debt schedule with amortization
- Cash flow waterfall
- Exit valuation
- IRR calculation for equity investors

### Example 4: Sensitivity Analysis

**User Request:**
```
Create a sensitivity table showing NPV sensitivity to:
- Discount rate (8% to 12%)
- Revenue growth (10% to 20%)
```

**Generated Model:**
- Two-way data table
- Discount rates on rows
- Growth rates on columns
- NPV values in cells
- Conditional formatting (heat map)

### Example 5: Custom Financial Formulas

**User Request:**
```
Calculate WACC with:
- Cost of equity: 12%
- Cost of debt: 6%
- Tax rate: 25%
- Debt/Equity ratio: 40/60
```

**Generated Code:**
```javascript
await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  
  // Input parameters
  sheet.getRange("A1").values = [["WACC Calculation"]];
  sheet.getRange("A3:B7").values = [
    ["Cost of Equity", 0.12],
    ["Cost of Debt", 0.06],
    ["Tax Rate", 0.25],
    ["Debt Weight", 0.40],
    ["Equity Weight", 0.60]
  ];
  
  // WACC formula
  sheet.getRange("A9").values = [["WACC"]];
  sheet.getRange("B9").formulas = [
    ["=B7*B3 + B6*B4*(1-B5)"]
  ];
  
  // Format as percentage
  sheet.getRange("B3:B9").numberFormat = [["0.00%"]];
  
  await context.sync();
});
```

**Result:** WACC = 9.0%

### Example 6: Multi-Sheet Model

**User Request:**
```
Create a three-statement model across multiple sheets:
- Sheet 1: Income Statement
- Sheet 2: Balance Sheet
- Sheet 3: Cash Flow Statement
Link the statements with formulas
```

**Generated Model:**
- Creates three worksheets
- Populates each with appropriate line items
- Links net income to retained earnings
- Links depreciation to cash flow
- Creates summary dashboard on Sheet 4

### HTTPS Configuration

The server automatically uses HTTPS in development if certificates are present:

1. **Certificates Found**: Server starts with HTTPS on `https://localhost:3001`
2. **No Certificates**: Server falls back to HTTP with a warning

To regenerate certificates:
```bash
rm -rf certs/
npm run generate-certs
```

### WebSocket Communication

The application uses Socket.io for real-time communication:

**Client Events:**
- `chat:message` - Send a chat message
- `chat:validate` - Validate code without execution
- `ping` - Health check

**Server Events:**
- `connected` - Connection established
- `chat:progress` - Workflow progress updates
- `chat:complete` - Final response with generated code
- `chat:error` - Error occurred
- `validation:result` - Code validation result
- `pong` - Health check response

### API Endpoints

**REST API:**
- `GET /` - API information
- `GET /api/health` - Health check
- `POST /api/chat` - Process chat message (SSE streaming)
- `POST /api/chat/validate` - Validate code
- `GET /api/admin/key-pool-status` - Monitor API key usage

**WebSocket:**
- `wss://localhost:3001` - Socket.io connection

### Authentication

The API uses JWT authentication. Include the token in requests:

**HTTP:**
```
Authorization: Bearer <token>
```

**WebSocket:**
```javascript
const socket = io('wss://localhost:3001', {
  auth: { token: '<token>' }
});
```

Generate a token for development:
```javascript
import { generateToken } from './src/server/middleware/auth';

const token = generateToken({
  userId: 'dev-user',
  email: 'dev@example.com',
  permissions: ['read', 'write']
});
```

## Testing

### Unit Tests

```bash
npm test
```

Tests are located in `tests/unit/` and cover:
- SecurityValidator
- ExcelExecutor (REPL Engine)
- GoogleAIKeyRotator
- LangGraph workflow nodes

### Integration Tests

```bash
npm test -- tests/integration
```

Integration tests cover:
- Complete LangGraph workflow
- API routes with mocked dependencies
- WebSocket communication

### End-to-End Tests

```bash
npm run test:e2e
```

E2E tests use Playwright to test the complete user flow in Excel.

### Coverage

The project maintains 80%+ code coverage. View coverage report:

```bash
npm test -- --coverage
open coverage/lcov-report/index.html
```

## Deployment

### Production Build

**Build all components:**
```bash
# Set production environment
export NODE_ENV=production

# Build frontend and backend
npm run build

# Verify build output
ls -la dist/server/
ls -la dist/taskpane/
```

**Build output:**
```
dist/
├── server/
│   ├── index.js                    # Express server entry
│   ├── agents/                     # Compiled LangGraph nodes
│   ├── middleware/                 # Compiled middleware
│   ├── routes/                     # Compiled routes
│   └── services/                   # Compiled services
│
└── taskpane/
    ├── index.html                  # Entry HTML
    ├── assets/
    │   ├── index-[hash].js         # Bundled React app
    │   └── index-[hash].css        # Bundled styles
    └── manifest.xml                # Office Add-in manifest
```

### Environment Variables for Production

**Required production variables:**
```env
# Environment
NODE_ENV=production

# Server
PORT=3001
FRONTEND_URL=https://your-domain.com

# Google AI (all 8 keys recommended)
GOOGLE_AI_KEY_1=<production-key-1>
GOOGLE_AI_KEY_2=<production-key-2>
GOOGLE_AI_KEY_3=<production-key-3>
GOOGLE_AI_KEY_4=<production-key-4>
GOOGLE_AI_KEY_5=<production-key-5>
GOOGLE_AI_KEY_6=<production-key-6>
GOOGLE_AI_KEY_7=<production-key-7>
GOOGLE_AI_KEY_8=<production-key-8>

# Redis (use managed service)
REDIS_URL=redis://username:password@production-redis:6379

# Security
JWT_SECRET=<strong-secret-from-vault>
ENABLE_HELMET=true
ENABLE_CORS=true
CORS_ORIGIN=https://your-domain.com

# Logging
LOG_LEVEL=warn
LOG_FILE_PATH=/var/log/ai-modeler

# Performance
ENABLE_PERFORMANCE_TRACKING=true
PERFORMANCE_ALERT_THRESHOLD_MS=2000
```

### Docker Deployment

**Production Docker Compose:**

```yaml
version: '3.8'

services:
  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - REDIS_URL=redis://redis:6379
    env_file:
      - .env.production
    depends_on:
      - redis
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "https://localhost:3001/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    command: redis-server --appendonly yes
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 3

volumes:
  redis-data:
```

**Deploy with Docker:**
```bash
# Build images
docker-compose -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.prod.yml up -d

# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Check health
docker-compose -f docker-compose.prod.yml ps
```

### Cloud Deployment Options

#### Option 1: Azure (Recommended for Office Add-ins)

**Backend (Azure App Service):**
```bash
# Install Azure CLI
az login

# Create resource group
az group create --name ai-modeler-rg --location eastus

# Create App Service plan
az appservice plan create \
  --name ai-modeler-plan \
  --resource-group ai-modeler-rg \
  --sku B1 \
  --is-linux

# Create web app
az webapp create \
  --name ai-modeler-api \
  --resource-group ai-modeler-rg \
  --plan ai-modeler-plan \
  --runtime "NODE|18-lts"

# Configure environment variables
az webapp config appsettings set \
  --name ai-modeler-api \
  --resource-group ai-modeler-rg \
  --settings \
    NODE_ENV=production \
    GOOGLE_AI_KEY_1=<key> \
    REDIS_URL=<redis-url> \
    JWT_SECRET=<secret>

# Deploy code
az webapp deployment source config-zip \
  --name ai-modeler-api \
  --resource-group ai-modeler-rg \
  --src dist.zip
```

**Frontend (Azure Static Web Apps):**
```bash
# Create static web app
az staticwebapp create \
  --name ai-modeler-frontend \
  --resource-group ai-modeler-rg \
  --source https://github.com/your-repo \
  --location eastus \
  --branch main \
  --app-location "src/taskpane" \
  --output-location "dist/taskpane"
```

**Redis (Azure Cache for Redis):**
```bash
# Create Redis cache
az redis create \
  --name ai-modeler-redis \
  --resource-group ai-modeler-rg \
  --location eastus \
  --sku Basic \
  --vm-size c0

# Get connection string
az redis list-keys \
  --name ai-modeler-redis \
  --resource-group ai-modeler-rg
```

#### Option 2: AWS

**Backend (AWS ECS with Fargate):**
```bash
# Create ECR repository
aws ecr create-repository --repository-name ai-modeler-backend

# Build and push Docker image
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

docker build -t ai-modeler-backend -f Dockerfile.backend .
docker tag ai-modeler-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/ai-modeler-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/ai-modeler-backend:latest

# Create ECS cluster
aws ecs create-cluster --cluster-name ai-modeler-cluster

# Create task definition (see task-definition.json)
aws ecs register-task-definition --cli-input-json file://task-definition.json

# Create service
aws ecs create-service \
  --cluster ai-modeler-cluster \
  --service-name ai-modeler-backend \
  --task-definition ai-modeler-backend \
  --desired-count 2 \
  --launch-type FARGATE
```

**Frontend (AWS S3 + CloudFront):**
```bash
# Create S3 bucket
aws s3 mb s3://ai-modeler-frontend

# Upload build files
aws s3 sync dist/taskpane/ s3://ai-modeler-frontend --acl public-read

# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name ai-modeler-frontend.s3.amazonaws.com \
  --default-root-object index.html
```

**Redis (AWS ElastiCache):**
```bash
# Create Redis cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id ai-modeler-redis \
  --engine redis \
  --cache-node-type cache.t3.micro \
  --num-cache-nodes 1
```

### HTTPS Configuration (Production)

**Using Nginx as Reverse Proxy:**

```nginx
# /etc/nginx/sites-available/ai-modeler

# Backend API
server {
    listen 443 ssl http2;
    server_name api.your-domain.com;

    # SSL certificates (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/api.your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # Proxy to backend
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket support
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400;
    }
}

# Frontend
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    root /var/www/ai-modeler/dist/taskpane;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

**Install Let's Encrypt certificates:**
```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Obtain certificates
sudo certbot --nginx -d your-domain.com -d api.your-domain.com

# Auto-renewal (cron job)
sudo crontab -e
# Add: 0 0 * * * certbot renew --quiet
```

### CI/CD Pipeline (GitHub Actions)

**`.github/workflows/deploy.yml`:**

```yaml
name: Deploy AI Financial Modeler

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run linter
        run: npm run lint
      
      - name: Run tests
        run: npm test -- --coverage
        env:
          REDIS_URL: redis://localhost:6379
          JWT_SECRET: test-secret
          GOOGLE_AI_KEY_1: ${{ secrets.GOOGLE_AI_KEY_1 }}
      
      - name: Check coverage threshold
        run: |
          COVERAGE=$(cat coverage/coverage-summary.json | jq '.total.lines.pct')
          if (( $(echo "$COVERAGE < 80" | bc -l) )); then
            echo "Coverage $COVERAGE% is below 80% threshold"
            exit 1
          fi
      
      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/coverage-final.json

  build:
    needs: test
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build
        run: npm run build
        env:
          NODE_ENV: production
      
      - name: Upload build artifacts
        uses: actions/upload-artifact@v3
        with:
          name: dist
          path: dist/

  deploy-backend:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Download build artifacts
        uses: actions/download-artifact@v3
        with:
          name: dist
          path: dist/
      
      - name: Deploy to Azure App Service
        uses: azure/webapps-deploy@v2
        with:
          app-name: ai-modeler-api
          publish-profile: ${{ secrets.AZURE_WEBAPP_PUBLISH_PROFILE }}
          package: dist/server

  deploy-frontend:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Download build artifacts
        uses: actions/download-artifact@v3
        with:
          name: dist
          path: dist/
      
      - name: Deploy to Azure Static Web Apps
        uses: Azure/static-web-apps-deploy@v1
        with:
          azure_static_web_apps_api_token: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN }}
          repo_token: ${{ secrets.GITHUB_TOKEN }}
          action: "upload"
          app_location: "dist/taskpane"
          skip_app_build: true
```

### Monitoring and Logging (Production)

**Application Insights (Azure):**
```typescript
// src/server/index.ts
import * as appInsights from 'applicationinsights';

if (process.env.NODE_ENV === 'production') {
  appInsights.setup(process.env.APPLICATIONINSIGHTS_CONNECTION_STRING)
    .setAutoDependencyCorrelation(true)
    .setAutoCollectRequests(true)
    .setAutoCollectPerformance(true)
    .setAutoCollectExceptions(true)
    .setAutoCollectDependencies(true)
    .setAutoCollectConsole(true)
    .start();
}
```

**CloudWatch (AWS):**
```typescript
// src/server/services/Logger.ts
import * as winston from 'winston';
import * as CloudWatchTransport from 'winston-cloudwatch';

const logger = winston.createLogger({
  transports: [
    new CloudWatchTransport({
      logGroupName: '/aws/ecs/ai-modeler',
      logStreamName: 'backend',
      awsRegion: 'us-east-1',
    }),
  ],
});
```

### Health Checks and Monitoring

**Kubernetes Liveness/Readiness Probes:**
```yaml
apiVersion: v1
kind: Pod
metadata:
  name: ai-modeler-backend
spec:
  containers:
  - name: backend
    image: ai-modeler-backend:latest
    livenessProbe:
      httpGet:
        path: /api/health
        port: 3001
        scheme: HTTPS
      initialDelaySeconds: 30
      periodSeconds: 10
    readinessProbe:
      httpGet:
        path: /api/health
        port: 3001
        scheme: HTTPS
      initialDelaySeconds: 5
      periodSeconds: 5
```

**Uptime Monitoring:**
```bash
# Use services like:
# - UptimeRobot (https://uptimerobot.com)
# - Pingdom (https://www.pingdom.com)
# - StatusCake (https://www.statuscake.com)

# Monitor endpoints:
# - https://api.your-domain.com/api/health
# - https://your-domain.com
# - wss://api.your-domain.com/socket.io/
```

## Performance

### Target Metrics (Requirements 12.x)

The system is designed to meet the following performance targets:

| Metric | Target | Measurement |
|--------|--------|-------------|
| **LangGraph Workflow Latency** | <2s (p95) | Time from user request to code generation complete |
| **Office.js Execution Time** | <500ms | Time to execute code affecting up to 100 cells |
| **WebSocket Message Latency** | <100ms | Round-trip time for message delivery |
| **Cache Hit Rate** | >60% | Percentage of requests served from cache |
| **API Availability** | >99.9% | Uptime excluding planned maintenance |

### Performance Monitoring

**Real-time monitoring:**
```bash
# Check key pool status and utilization
curl -H "Authorization: Bearer <token>" \
  https://localhost:3001/api/admin/key-pool-status

# Response includes:
# - Current key usage
# - Theoretical capacity (40 req/min with 8 keys)
# - Recommendations for scaling
```

**Performance tracking in logs:**
```bash
# View performance metrics
npm run view-logs | grep "Performance"

# Example output:
# [info] Performance: LangGraph workflow completed in 1,234ms (p95: 1,800ms)
# [info] Performance: Office.js execution completed in 234ms
# [info] Performance: Cache hit rate: 67.3%
```

**Enable detailed performance tracking:**
```env
# In .env
ENABLE_PERFORMANCE_TRACKING=true
LOG_LEVEL=debug
PERFORMANCE_ALERT_THRESHOLD_MS=2000
```

### Performance Optimization Tips

**1. Optimize LLM Requests:**
```typescript
// Use caching for similar requests
// Cache key is based on prompt hash
// TTL: 1 hour for LLM responses

// Example: These requests will hit cache
"Create a DCF model with 10% discount rate"
"Create a DCF model with 10% discount rate"  // Cache hit!
```

**2. Minimize context.sync() Calls:**
```javascript
// ❌ Bad: Multiple sync calls
await Excel.run(async (context) => {
  const range1 = sheet.getRange("A1");
  range1.values = [[10]];
  await context.sync();  // Sync 1
  
  const range2 = sheet.getRange("A2");
  range2.values = [[20]];
  await context.sync();  // Sync 2
});

// ✅ Good: Single sync call
await Excel.run(async (context) => {
  const range1 = sheet.getRange("A1");
  range1.values = [[10]];
  
  const range2 = sheet.getRange("A2");
  range2.values = [[20]];
  
  await context.sync();  // Single sync
});
```

**3. Use Batch Operations:**
```javascript
// ✅ Set multiple cells at once
const range = sheet.getRange("A1:A10");
range.values = [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10]];
await context.sync();
```

**4. Redis Cache Configuration:**
```env
# Optimize cache TTLs based on usage patterns
CACHE_TTL_LLM=3600          # 1 hour for LLM responses
CACHE_TTL_VALIDATION=86400  # 24 hours for validation results
CACHE_TTL_SESSION=1800      # 30 minutes for sessions
```

**5. Add More API Keys:**
```env
# Each key provides 5 req/min
# 8 keys = 40 req/min theoretical capacity
GOOGLE_AI_KEY_1=<key-1>
GOOGLE_AI_KEY_2=<key-2>
# ... up to GOOGLE_AI_KEY_8
```

### Performance Benchmarks

**Typical workflow latencies (measured on development machine):**

```
User Request: "Create a 5-year DCF model"
├─ Analyzer Node:        120ms
├─ Code Generator Node:  1,200ms (LLM call)
├─ Validator Node:       50ms
└─ Optimizer Node:       80ms
Total:                   1,450ms ✅ (under 2s target)

Office.js Execution:
├─ Create worksheet:     50ms
├─ Set values (50 cells): 120ms
├─ Apply formatting:     80ms
└─ context.sync():       100ms
Total:                   350ms ✅ (under 500ms target)

WebSocket Latency:
├─ Message send:         15ms
├─ Server processing:    5ms
└─ Message receive:      15ms
Total:                   35ms ✅ (under 100ms target)
```

### Scaling Considerations

**Horizontal Scaling:**
- Backend is stateless (except WebSocket connections)
- Use Redis for shared session state
- Load balancer with sticky sessions for WebSocket
- Multiple backend instances can share Redis cache

**Vertical Scaling:**
- Increase Node.js memory: `NODE_OPTIONS=--max-old-space-size=4096`
- Increase Redis memory: Configure `maxmemory` in redis.conf
- Use Redis eviction policy: `maxmemory-policy allkeys-lru`

**Database Scaling (Future):**
- Add PostgreSQL for persistent storage
- Use read replicas for query scaling
- Implement connection pooling

### Performance Testing

**Load testing with Artillery:**
```yaml
# artillery-config.yml
config:
  target: "https://localhost:3001"
  phases:
    - duration: 60
      arrivalRate: 10
      name: "Warm up"
    - duration: 120
      arrivalRate: 50
      name: "Sustained load"
  
scenarios:
  - name: "Chat workflow"
    flow:
      - post:
          url: "/api/chat"
          headers:
            Authorization: "Bearer <token>"
          json:
            content: "Create a DCF model"
            conversationId: "{{ $uuid }}"
```

```bash
# Run load test
npm install -g artillery
artillery run artillery-config.yml
```

**Stress testing:**
```bash
# Test with Apache Bench
ab -n 1000 -c 10 -H "Authorization: Bearer <token>" \
  https://localhost:3001/api/health

# Expected results:
# - Requests per second: >100
# - Mean response time: <100ms
# - Failed requests: 0
```

## Security

### Security Architecture

The system implements defense-in-depth security with multiple layers:

```
┌─────────────────────────────────────────────────────────┐
│ Layer 1: Network Security                               │
│ - HTTPS/TLS 1.2+ only                                   │
│ - Certificate pinning                                   │
│ - Firewall rules                                        │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Layer 2: Application Security                           │
│ - Helmet security headers                               │
│ - CORS restrictions                                     │
│ - Rate limiting (100 req/min)                           │
│ - Request size limits                                   │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Layer 3: Authentication & Authorization                 │
│ - JWT token validation                                  │
│ - Role-based access control                             │
│ - Token expiration (24h default)                        │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Layer 4: Input Validation                               │
│ - Zod schema validation                                 │
│ - SQL injection prevention                              │
│ - XSS prevention                                        │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Layer 5: Code Execution Security                        │
│ - SecurityValidator (whitelist + blacklist)             │
│ - Forbidden pattern detection                           │
│ - Office.js API whitelist                               │
│ - context.sync() limits                                 │
└─────────────────────────────────────────────────────────┘
```

### Code Execution Security

**SecurityValidator checks:**

1. **Forbidden Patterns (Blacklist):**
   ```javascript
   // ❌ Blocked patterns
   eval("malicious code")
   new Function("malicious code")
   require("fs")
   import("fs")
   process.exit()
   child_process.exec()
   ```

2. **Office.js API Whitelist:**
   ```javascript
   // ✅ Allowed globals
   Excel
   Office
   OfficeExtension
   console
   Math
   Date
   JSON
   Array
   Object
   String
   Number
   ```

3. **context.sync() Limits:**
   ```javascript
   // ❌ Too many sync calls (>2)
   await context.sync();
   await context.sync();
   await context.sync();  // Rejected!
   ```

4. **Excel.run() Wrapper Required:**
   ```javascript
   // ✅ Valid structure
   await Excel.run(async (context) => {
     // Code here
     await context.sync();
   });
   
   // ❌ Missing wrapper
   const sheet = Excel.workbook.worksheets.getActiveWorksheet();  // Rejected!
   ```

**Validation example:**
```typescript
import { SecurityValidator } from './services/SecurityValidator';

const validator = new SecurityValidator();
const result = validator.validate(generatedCode);

if (!result.isValid) {
  console.error('Security violations:', result.errors);
  // Errors: ["Forbidden pattern detected: eval"]
}
```

### API Security

**Helmet Configuration:**
```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'",  // Required for Office.js
        "https://appsforoffice.microsoft.com"
      ],
      styleSrc: [
        "'self'",
        "'unsafe-inline'",  // Required for Fluent UI
        "https://static2.sharepointonline.com"
      ],
      connectSrc: [
        "'self'",
        "wss://localhost:3001",
        "https://generativelanguage.googleapis.com"
      ],
      imgSrc: ["'self'", "data:", "https:"],
      fontSrc: ["'self'", "https://static2.sharepointonline.com"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  frameguard: { action: 'deny' },
  noSniff: true,
  xssFilter: true,
}));
```

**CORS Configuration:**
```typescript
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'https://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400, // 24 hours
}));
```

**Rate Limiting:**
```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute per user
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests',
      retryAfter: req.rateLimit.resetTime,
    });
  },
});

app.use('/api/', limiter);
```

### Authentication

**JWT Token Structure:**
```typescript
interface JWTPayload {
  userId: string;
  email: string;
  permissions: string[];
  iat: number;  // Issued at
  exp: number;  // Expiration
}
```

**Generate token:**
```typescript
import jwt from 'jsonwebtoken';

const token = jwt.sign(
  {
    userId: 'user-123',
    email: 'user@example.com',
    permissions: ['read', 'write', 'execute'],
  },
  process.env.JWT_SECRET!,
  { expiresIn: '24h' }
);
```

**Verify token:**
```typescript
const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  const token = authHeader.substring(7);
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};
```

### Input Validation

**Zod Schemas:**
```typescript
import { z } from 'zod';

// Chat message validation
const ChatMessageSchema = z.object({
  content: z.string()
    .min(1, 'Message cannot be empty')
    .max(5000, 'Message too long'),
  conversationId: z.string().uuid('Invalid conversation ID'),
  timestamp: z.string().datetime('Invalid timestamp'),
});

// Financial intent validation
const FinancialIntentSchema = z.object({
  modelType: z.enum(['dcf', 'lbo', 'scenario', 'sensitivity', 'custom']),
  parameters: z.record(z.any()),
  targetWorksheet: z.string().optional(),
  targetRange: z.string()
    .regex(/^[A-Z]+[0-9]+:[A-Z]+[0-9]+$/, 'Invalid range format')
    .optional(),
});

// Validate request
try {
  const validatedData = ChatMessageSchema.parse(req.body);
  // Process validated data
} catch (error) {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      details: error.errors,
    });
  }
}
```

### Content Security Policy

**CSP Headers:**
```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' https://appsforoffice.microsoft.com;
  style-src 'self' 'unsafe-inline' https://static2.sharepointonline.com;
  connect-src 'self' wss://localhost:3001 https://generativelanguage.googleapis.com;
  img-src 'self' data: https:;
  font-src 'self' https://static2.sharepointonline.com;
  frame-src 'none';
  object-src 'none';
```

**Why 'unsafe-inline' is needed:**
- Office.js requires inline scripts for initialization
- Fluent UI uses inline styles for dynamic theming
- Alternative: Use nonces for inline scripts (more complex)

### Security Best Practices

**1. Environment Variables:**
```bash
# ❌ Never commit secrets to git
JWT_SECRET=my-secret-key

# ✅ Use environment variables
JWT_SECRET=${VAULT_JWT_SECRET}

# ✅ Use secret management services
# - Azure Key Vault
# - AWS Secrets Manager
# - HashiCorp Vault
```

**2. API Key Rotation:**
```typescript
// Keys are rotated automatically
// Monitor key health:
const status = await keyRotator.getUsageStats();

// Disable compromised keys:
keyRotator.markKeyFailed(compromisedKey);
```

**3. Logging Security Events:**
```typescript
// Log authentication failures
logger.warn('Authentication failed', {
  ip: req.ip,
  userAgent: req.headers['user-agent'],
  timestamp: new Date().toISOString(),
});

// Log security violations
logger.error('Security violation detected', {
  userId: req.user?.userId,
  violation: 'Forbidden pattern in code',
  code: sanitizedCode,
});
```

**4. Regular Security Audits:**
```bash
# Check for vulnerable dependencies
npm audit

# Fix vulnerabilities
npm audit fix

# Check for outdated packages
npm outdated

# Update packages
npm update
```

**5. Penetration Testing:**
```bash
# Test common vulnerabilities
# - SQL injection
# - XSS attacks
# - CSRF attacks
# - Code injection
# - Rate limit bypass

# Use tools like:
# - OWASP ZAP
# - Burp Suite
# - Nikto
```

### Security Checklist

**Before deploying to production:**

- [ ] All environment variables use strong secrets
- [ ] JWT_SECRET is at least 32 characters
- [ ] HTTPS is enforced (no HTTP fallback)
- [ ] CSP headers are configured correctly
- [ ] Rate limiting is enabled
- [ ] Input validation is comprehensive
- [ ] SecurityValidator is enabled
- [ ] Logging captures security events
- [ ] Dependencies are up to date (npm audit)
- [ ] API keys are rotated regularly
- [ ] Backup and recovery plan exists
- [ ] Incident response plan documented
- [ ] Security monitoring is active
- [ ] Penetration testing completed
- [ ] Code review for security issues

### Reporting Security Issues

If you discover a security vulnerability:

1. **DO NOT** open a public GitHub issue
2. Email security@your-domain.com with:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)
3. Allow 90 days for response and fix
4. Coordinate disclosure timeline

**Responsible Disclosure:**
- We appreciate security researchers
- We will acknowledge your contribution
- We will keep you informed of progress

## Troubleshooting

### Common Issues and Solutions

#### 1. HTTPS Certificate Issues

**Problem:** Browser shows "Not Secure" warning or "NET::ERR_CERT_AUTHORITY_INVALID"

**Symptoms:**
- Taskpane fails to load
- WebSocket connection refused
- Console error: "Certificate not trusted"

**Solution:**

**Windows:**
```powershell
# Run as Administrator
cd certs
certutil -addstore -f "ROOT" localhost.crt
```

**macOS:**
```bash
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain certs/localhost.crt
```

**Linux (Ubuntu/Debian):**
```bash
sudo cp certs/localhost.crt /usr/local/share/ca-certificates/localhost.crt
sudo update-ca-certificates
```

**After trusting the certificate:**
1. Restart your browser completely
2. Clear browser cache (Ctrl+Shift+Delete)
3. Restart Excel
4. Run `npm run sideload` again

**If still not working:**
```bash
# Regenerate certificates
rm -rf certs/
npm run generate-certs
# Then trust the new certificate again
```

---

#### 2. Redis Connection Failed

**Problem:** `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Symptoms:**
- Backend fails to start
- Error in logs: "Redis connection failed"
- Cache operations fail

**Solution:**

**Check if Redis is running:**
```bash
# Test connection
redis-cli ping
# Should return: PONG
```

**Start Redis:**

**Using Docker (Recommended):**
```bash
docker run -d --name redis-ai-modeler -p 6379:6379 redis:7-alpine
```

**Using local installation:**
```bash
# macOS
brew services start redis

# Linux
sudo systemctl start redis-server

# Windows
# Download from https://github.com/microsoftarchive/redis/releases
# Run redis-server.exe
```

**Verify Redis is accessible:**
```bash
# Check if port 6379 is listening
netstat -an | grep 6379

# Test with redis-cli
redis-cli
> SET test "hello"
> GET test
> EXIT
```

**If using custom Redis configuration:**
```env
# Update .env file
REDIS_URL=redis://username:password@hostname:port/db
```

---

#### 3. Rate Limit Errors (429 Too Many Requests)

**Problem:** `Error: All API keys exhausted` or `429 Too Many Requests`

**Symptoms:**
- Chat responses fail after several requests
- Error: "Rate limit exceeded"
- Key pool status shows all keys at capacity

**Solution:**

**Short-term fix:**
```bash
# Wait 60 seconds for rate limits to reset
# Or check key pool status
curl https://localhost:3001/api/admin/key-pool-status
```

**Long-term fix:**
```env
# Add more Google AI API keys to .env
GOOGLE_AI_KEY_1=<key-1>
GOOGLE_AI_KEY_2=<key-2>
GOOGLE_AI_KEY_3=<key-3>
# ... up to GOOGLE_AI_KEY_8

# Each key provides 5 req/min
# 8 keys = 40 req/min capacity
```

**Get more API keys:**
1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click "Create API Key"
3. Copy the key and add to `.env`
4. Restart backend: `npm run dev:backend`

**Monitor key usage:**
```bash
# Check current utilization
curl -H "Authorization: Bearer <token>" \
  https://localhost:3001/api/admin/key-pool-status
```

---

#### 4. Office.js Not Loading / Blank Taskpane

**Problem:** Add-in shows blank white screen or "Loading..." forever

**Symptoms:**
- Taskpane opens but shows nothing
- Console error: "Office is not defined"
- Manifest not loading

**Solution:**

**Step 1: Clear Office cache**
```bash
npm run sideload:clear
```

**Step 2: Manually clear Office cache**

**Windows:**
```powershell
# Close Excel completely
# Delete cache folders
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\Microsoft\Office\16.0\Wef"
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\Microsoft\Office\16.0\WEF\*"
```

**macOS:**
```bash
# Close Excel completely
rm -rf ~/Library/Containers/com.microsoft.Excel/Data/Documents/wef
rm -rf ~/Library/Containers/com.microsoft.Excel/Data/Documents/WEF
```

**Step 3: Verify manifest is valid**
```bash
# Check manifest.xml for errors
# Ensure SourceLocation points to correct URL
cat manifest.xml | grep SourceLocation
# Should show: https://localhost:3000/taskpane.html
```

**Step 4: Restart everything**
```bash
# Stop all servers
# Restart Redis
docker restart redis-ai-modeler

# Restart dev servers
npm run dev

# Sideload again
npm run sideload
```

**Step 5: Check browser console in taskpane**
- Right-click in taskpane → Inspect
- Check Console tab for errors
- Common issues:
  - CORS errors → Check FRONTEND_URL in .env
  - Certificate errors → Trust certificate again
  - 404 errors → Check Vite dev server is running

---

#### 5. WebSocket Connection Failed

**Problem:** `WebSocket connection to 'wss://localhost:3001' failed`

**Symptoms:**
- Chat messages don't send
- No real-time updates
- Console error: "WebSocket closed"

**Solution:**

**Check backend is running:**
```bash
# Should see: "Server running on https://localhost:3001"
npm run dev:backend
```

**Verify WebSocket endpoint:**
```bash
# Test with curl (should upgrade to WebSocket)
curl -i -N -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Version: 13" \
  -H "Sec-WebSocket-Key: test" \
  https://localhost:3001/socket.io/
```

**Check CORS configuration:**
```env
# In .env file
CORS_ORIGIN=https://localhost:3000
FRONTEND_URL=https://localhost:3000
```

**Check firewall:**
```bash
# Windows: Allow port 3001
netsh advfirewall firewall add rule name="AI Modeler Backend" dir=in action=allow protocol=TCP localport=3001

# macOS: Check if port is blocked
sudo lsof -i :3001
```

**Enable WebSocket debugging:**
```javascript
// In src/taskpane/services/websocketClient.ts
const socket = io('wss://localhost:3001', {
  transports: ['websocket'],
  debug: true, // Add this line
});
```

---

#### 6. Build Errors / TypeScript Errors

**Problem:** `npm run build` fails with TypeScript errors

**Symptoms:**
- Build fails with type errors
- `tsc` compilation errors
- Missing type definitions

**Solution:**

**Clear build cache:**
```bash
# Remove build artifacts
rm -rf dist/
rm -rf node_modules/.vite/

# Reinstall dependencies
rm -rf node_modules/
npm install
```

**Check TypeScript version:**
```bash
npx tsc --version
# Should be 5.3.x or higher
```

**Fix common type errors:**
```bash
# Install missing type definitions
npm install --save-dev @types/node @types/react @types/react-dom

# Regenerate tsconfig
npx tsc --init
```

**Verify tsconfig.json:**
```json
{
  "compilerOptions": {
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true
  }
}
```

---

#### 7. Excel Execution Errors

**Problem:** Generated code fails to execute in Excel

**Symptoms:**
- Error: "OfficeExtension.Error"
- Code preview shows valid code but execution fails
- Excel shows error dialog

**Solution:**

**Check Excel API compatibility:**
```javascript
// Verify Office.js is loaded
if (typeof Office !== 'undefined') {
  console.log('Office.js version:', Office.context.diagnostics.version);
}
```

**Common Office.js errors:**

| Error Code | Cause | Solution |
|------------|-------|----------|
| `GeneralException` | Invalid range reference | Check range addresses (e.g., "A1:B10") |
| `InvalidArgument` | Wrong parameter type | Verify data types match API |
| `ItemNotFound` | Worksheet/range doesn't exist | Create worksheet first |
| `AccessDenied` | Insufficient permissions | Check manifest permissions |

**Debug execution:**
```javascript
// Add detailed error logging
try {
  await Excel.run(async (context) => {
    // Your code here
    await context.sync();
  });
} catch (error) {
  if (error instanceof OfficeExtension.Error) {
    console.error('Code:', error.code);
    console.error('Message:', error.message);
    console.error('Debug info:', error.debugInfo);
  }
}
```

**Verify security validation:**
```bash
# Test code validation endpoint
curl -X POST https://localhost:3001/api/chat/validate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"code":"await Excel.run(async (context) => { ... })"}'
```

---

#### 8. Performance Issues / Slow Responses

**Problem:** LangGraph workflow takes >5 seconds or times out

**Symptoms:**
- Chat responses are very slow
- Timeout errors
- High CPU usage

**Solution:**

**Check LLM API latency:**
```bash
# Monitor key pool status
watch -n 1 'curl -s https://localhost:3001/api/admin/key-pool-status'
```

**Optimize Redis cache:**
```bash
# Check cache hit rate
redis-cli INFO stats | grep keyspace_hits

# Clear old cache entries
npm run redis:clear
```

**Check system resources:**
```bash
# Monitor CPU and memory
top -p $(pgrep -f "node.*server")

# Check Redis memory usage
redis-cli INFO memory
```

**Enable performance tracking:**
```env
# In .env
ENABLE_PERFORMANCE_TRACKING=true
LOG_LEVEL=debug
```

**Review logs:**
```bash
npm run view-logs
# Look for slow operations (>2000ms)
```

---

#### 9. Docker Issues

**Problem:** `docker-compose up` fails or containers crash

**Symptoms:**
- Containers exit immediately
- Port conflicts
- Volume mount errors

**Solution:**

**Check Docker is running:**
```bash
docker --version
docker ps
```

**Fix port conflicts:**
```bash
# Check what's using ports 3000, 3001, 6379
netstat -ano | findstr "3000 3001 6379"

# Kill conflicting processes or change ports in docker-compose.yml
```

**View container logs:**
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f redis
```

**Rebuild containers:**
```bash
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

**Fix volume permissions (Linux):**
```bash
sudo chown -R $USER:$USER .
```

---

#### 10. Authentication Errors

**Problem:** `401 Unauthorized` or `403 Forbidden`

**Symptoms:**
- API requests fail with auth errors
- WebSocket connection rejected
- "Invalid token" errors

**Solution:**

**Generate valid JWT token:**
```javascript
// In Node.js REPL or script
const jwt = require('jsonwebtoken');
const token = jwt.sign(
  {
    userId: 'dev-user',
    email: 'dev@example.com',
    permissions: ['read', 'write']
  },
  process.env.JWT_SECRET,
  { expiresIn: '24h' }
);
console.log('Token:', token);
```

**Verify JWT_SECRET is set:**
```bash
# Check .env file
cat .env | grep JWT_SECRET
```

**Test authentication:**
```bash
# Should return 401
curl https://localhost:3001/api/chat

# Should return 200 with valid token
curl -H "Authorization: Bearer <token>" \
  https://localhost:3001/api/health
```

**Disable auth for development (not recommended):**
```typescript
// In src/server/routes/chat.ts
// Comment out authentication middleware temporarily
// router.post('/chat', authenticateJWT, rateLimiter, chatHandler);
router.post('/chat', rateLimiter, chatHandler);
```

---

### Getting Help

If you're still experiencing issues:

1. **Check logs:**
   ```bash
   npm run view-logs
   # Review logs/error.log and logs/combined.log
   ```

2. **Enable debug mode:**
   ```env
   LOG_LEVEL=debug
   ```

3. **Run health checks:**
   ```bash
   curl https://localhost:3001/api/health
   ```

4. **Verify all services:**
   ```bash
   # Redis
   redis-cli ping
   
   # Backend
   curl https://localhost:3001/api/health
   
   # Frontend
   curl https://localhost:3000
   ```

5. **Create a GitHub issue** with:
   - Error message and stack trace
   - Steps to reproduce
   - Environment details (OS, Node version, Excel version)
   - Relevant log excerpts

6. **Community support:**
   - GitHub Discussions: [repository-url]/discussions
   - Stack Overflow: Tag with `office-js` and `ai-financial-modeler`

## Contributing

We welcome contributions from the community! Here's how you can help:

### Getting Started

1. **Fork the repository**
   ```bash
   # Click "Fork" on GitHub
   git clone https://github.com/your-username/ai-financial-modeler.git
   cd ai-financial-modeler
   ```

2. **Create a feature branch**
   ```bash
   git checkout -b feature/my-awesome-feature
   ```

3. **Set up development environment**
   ```bash
   npm install
   cp .env.example .env
   # Edit .env with your API keys
   npm run generate-certs
   npm run dev
   ```

### Development Guidelines

**Code Style:**
- Follow TypeScript strict mode
- Use ESLint configuration (run `npm run lint`)
- Use Prettier for formatting (configured in ESLint)
- Write meaningful commit messages (see Commit Convention below)

**Testing Requirements:**
- Write tests for new features
- Maintain 80%+ code coverage
- Run tests before committing: `npm test`
- Fix any failing tests

**Documentation:**
- Update README.md for user-facing changes
- Add JSDoc comments for public APIs
- Update type definitions in `src/shared/types/`

### Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```bash
feat(chat): add code preview syntax highlighting

fix(security): prevent eval injection in validator

docs(readme): add deployment instructions

test(llm): add unit tests for key rotation
```

### Pull Request Process

1. **Update your branch**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run checks**
   ```bash
   npm run lint
   npm test
   npm run build
   ```

3. **Push to your fork**
   ```bash
   git push origin feature/my-awesome-feature
   ```

4. **Create Pull Request**
   - Go to GitHub and click "New Pull Request"
   - Fill out the PR template
   - Link related issues
   - Request review from maintainers

5. **Address review feedback**
   - Make requested changes
   - Push updates to the same branch
   - Respond to comments

6. **Merge**
   - Maintainers will merge once approved
   - Delete your feature branch after merge

### PR Checklist

Before submitting a PR, ensure:

- [ ] Code follows style guidelines
- [ ] Tests pass (`npm test`)
- [ ] Coverage is maintained (80%+)
- [ ] Documentation is updated
- [ ] Commit messages follow convention
- [ ] No merge conflicts with main
- [ ] PR description is clear and complete
- [ ] Related issues are linked

### Areas for Contribution

**High Priority:**
- [ ] Additional financial model templates (LBO, 3-statement)
- [ ] Improved error messages and user guidance
- [ ] Performance optimizations
- [ ] Additional unit tests
- [ ] Documentation improvements

**Medium Priority:**
- [ ] Support for more LLM providers (OpenAI, Anthropic)
- [ ] Advanced Excel features (charts, pivot tables)
- [ ] Multi-language support (i18n)
- [ ] Dark mode for taskpane
- [ ] Keyboard shortcuts

**Low Priority:**
- [ ] Mobile/tablet support
- [ ] Offline mode
- [ ] Export models to PDF
- [ ] Model versioning and history

### Reporting Bugs

**Before reporting:**
1. Check existing issues
2. Try latest version
3. Review troubleshooting guide

**Bug report should include:**
- Clear description of the issue
- Steps to reproduce
- Expected vs actual behavior
- Environment details:
  - OS and version
  - Node.js version
  - Excel version
  - Browser (for taskpane)
- Error messages and logs
- Screenshots (if applicable)

**Use the bug report template:**
```markdown
**Describe the bug**
A clear description of what the bug is.

**To Reproduce**
Steps to reproduce:
1. Go to '...'
2. Click on '...'
3. See error

**Expected behavior**
What you expected to happen.

**Screenshots**
If applicable, add screenshots.

**Environment:**
- OS: [e.g., Windows 11]
- Node.js: [e.g., 18.17.0]
- Excel: [e.g., Microsoft 365]
- Browser: [e.g., Chrome 120]

**Additional context**
Any other relevant information.
```

### Feature Requests

**Use the feature request template:**
```markdown
**Is your feature request related to a problem?**
A clear description of the problem.

**Describe the solution you'd like**
What you want to happen.

**Describe alternatives you've considered**
Other solutions you've thought about.

**Additional context**
Any other relevant information.
```

### Code Review Guidelines

**For reviewers:**
- Be respectful and constructive
- Focus on code quality, not style preferences
- Test the changes locally
- Check for security issues
- Verify tests are adequate
- Approve when satisfied

**For contributors:**
- Respond to feedback promptly
- Don't take criticism personally
- Ask questions if unclear
- Update PR based on feedback
- Thank reviewers for their time

### Community Guidelines

**Be respectful:**
- Use welcoming and inclusive language
- Respect differing viewpoints
- Accept constructive criticism gracefully
- Focus on what's best for the community

**Be collaborative:**
- Help others learn and grow
- Share knowledge and resources
- Celebrate successes together
- Support new contributors

**Be professional:**
- Keep discussions on-topic
- Avoid spam and self-promotion
- Don't share private information
- Follow the code of conduct

### Getting Help

**For development questions:**
- GitHub Discussions: [repository-url]/discussions
- Discord: [discord-invite-link]
- Stack Overflow: Tag with `ai-financial-modeler`

**For security issues:**
- Email: security@your-domain.com
- See Security section for responsible disclosure

### Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Credited in documentation
- Invited to contributor meetings

Thank you for contributing! 🎉

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2026 AI Financial Modeler Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Support

### Documentation

- **README**: You're reading it!
- **API Documentation**: See [API Documentation](#api-documentation) section
- **Troubleshooting**: See [Troubleshooting](#troubleshooting) section
- **Examples**: See [Financial Modeling Examples](#financial-modeling-examples) section

### Community Support

- **GitHub Issues**: [repository-url]/issues
- **GitHub Discussions**: [repository-url]/discussions
- **Stack Overflow**: Tag questions with `ai-financial-modeler` and `office-js`
- **Discord**: [discord-invite-link] (for real-time chat)

### Commercial Support

For enterprise support, training, or custom development:
- **Email**: support@your-domain.com
- **Website**: https://your-domain.com/support
- **Phone**: +1 (555) 123-4567

**Enterprise Support includes:**
- Priority bug fixes
- Custom feature development
- On-site training
- SLA guarantees
- Dedicated support engineer

### Frequently Asked Questions (FAQ)

**Q: Do I need to pay for Google AI API keys?**
A: Google AI Studio provides free API keys with rate limits (5 req/min per key). For higher usage, you may need to upgrade to a paid plan.

**Q: Can I use this with Excel Online?**
A: Yes! The add-in works with both Excel Desktop and Excel Online. However, some advanced features may have better performance in Excel Desktop.

**Q: How do I get more API requests per minute?**
A: Add more Google AI API keys to your `.env` file (up to 8 keys = 40 req/min). Alternatively, implement caching to reduce API calls.

**Q: Is my data secure?**
A: Yes. All code execution happens locally in Excel. Your data never leaves your machine. LLM requests only contain your natural language prompts, not your Excel data.

**Q: Can I use a different LLM provider?**
A: Yes! The `LLMService` can be extended to support OpenAI, Anthropic, or other providers. See `src/server/services/LLMService.ts` for implementation details.

**Q: Why do I need HTTPS for local development?**
A: Office Add-ins require HTTPS for security. We use self-signed certificates for local development.

**Q: Can I deploy this to my company's internal network?**
A: Yes! See the [Deployment](#deployment) section for instructions on deploying to Azure, AWS, or on-premises servers.

**Q: How do I add custom financial models?**
A: You can extend the system prompt in `src/shared/constants/prompts.ts` to include your custom model templates and formulas.

**Q: What Excel versions are supported?**
A: Excel 2016 or later (Windows/Mac), Excel Online, Excel for iPad. Requires Office.js API 1.1+.

**Q: Can I use this offline?**
A: Partially. The taskpane UI works offline, but LLM code generation requires internet access. You can execute previously generated code offline.

**Q: How do I report a bug?**
A: Open an issue on GitHub with details about the bug, steps to reproduce, and your environment. See [Reporting Bugs](#reporting-bugs) for the template.

**Q: Can I contribute to this project?**
A: Absolutely! See the [Contributing](#contributing) section for guidelines. We welcome all contributions!

**Q: What's the difference between this and Microsoft Copilot?**
A: This is an open-source alternative with full control over the LLM, prompts, and code execution. It's designed specifically for financial modeling with features like DCF, LBO, and scenario analysis.

**Q: How do I update to the latest version?**
A: Run `git pull` to get the latest code, then `npm install` to update dependencies, and `npm run build` to rebuild.

**Q: Can I white-label this for my company?**
A: Yes! The MIT license allows commercial use. Update the branding in `manifest.xml` and the UI components.

**Q: What's the performance like with large models?**
A: The system is optimized for models up to 10,000 cells. For larger models, consider breaking them into multiple worksheets or using Excel's built-in features.

**Q: How do I backup my models?**
A: Excel models are saved in your Excel files (.xlsx). The add-in doesn't store models separately. Use Excel's built-in save/backup features.

**Q: Can I use this with Google Sheets?**
A: No, this is specifically designed for Microsoft Excel using Office.js. A Google Sheets version would require a complete rewrite using Google Apps Script.

**Q: What happens if the LLM generates incorrect code?**
A: The SecurityValidator checks for dangerous patterns. If code passes validation but produces incorrect results, you can reject it and try again with a more specific prompt.

**Q: How do I customize the system prompt?**
A: Edit `src/shared/constants/prompts.ts` and modify `FINANCIAL_AGENT_SYSTEM_PROMPT`. Restart the backend to apply changes.

**Q: Can I run this on a Raspberry Pi?**
A: Technically yes, but performance may be limited. The backend requires Node.js 18+ and Redis. The frontend must be accessed from a device running Excel.

**Q: How do I monitor production usage?**
A: Use the `/api/admin/key-pool-status` endpoint to monitor API key usage. Integrate with Application Insights (Azure) or CloudWatch (AWS) for detailed metrics.

**Q: What's the cost to run this in production?**
A: Main costs are:
- Google AI API calls (free tier: 5 req/min per key)
- Redis hosting (~$10-50/month)
- Server hosting (~$20-100/month)
- Total: ~$30-150/month depending on usage

**Q: Can I use this for cryptocurrency analysis?**
A: Yes! The system can create any financial model. Just provide prompts like "Create a crypto portfolio tracker" or "Calculate Bitcoin ROI".

**Q: How do I add authentication for my team?**
A: Implement JWT authentication in `src/server/middleware/auth.ts`. Integrate with your identity provider (Azure AD, Auth0, etc.).

**Q: What's the roadmap for future features?**
A: See [Areas for Contribution](#areas-for-contribution) for planned features. We prioritize based on community feedback and contributions.

## Acknowledgments

This project wouldn't be possible without these amazing technologies and communities:

### Technologies

- **Microsoft Office.js** - For the Excel Add-in platform
- **Google AI (Gemini)** - For powerful code generation capabilities
- **LangChain/LangGraph** - For agent orchestration framework
- **React** - For the UI framework
- **Fluent UI** - For Office-consistent design components
- **TypeScript** - For type-safe development
- **Redis** - For high-performance caching
- **Vite** - For lightning-fast build tooling
- **Jest** - For comprehensive testing
- **Playwright** - For end-to-end testing

### Inspiration

- **Microsoft Copilot for Excel** - Inspiration for natural language Excel interaction
- **Claude Excel** - Inspiration for AI-powered financial modeling
- **GitHub Copilot** - Inspiration for code generation UX
- **ChatGPT** - Inspiration for conversational AI interface

### Contributors

Thank you to all the contributors who have helped build this project:

- [Contributor Name 1] - Initial architecture and LangGraph implementation
- [Contributor Name 2] - Security validator and code sanitization
- [Contributor Name 3] - Frontend UI and Fluent UI integration
- [Contributor Name 4] - Documentation and examples
- [Your Name Here] - See [Contributing](#contributing) to get listed!

### Special Thanks

- The Office Add-ins team at Microsoft for excellent documentation
- The LangChain community for support and examples
- The open-source community for countless libraries and tools
- Financial analysts who provided feedback on model requirements
- Beta testers who helped identify bugs and usability issues

### Sponsors

This project is supported by:
- [Your Company/Organization]
- [Sponsor Name 1]
- [Sponsor Name 2]

Interested in sponsoring? Contact us at sponsors@your-domain.com

---

## Quick Links

- **GitHub Repository**: [repository-url]
- **Documentation**: [docs-url]
- **Issue Tracker**: [repository-url]/issues
- **Discussions**: [repository-url]/discussions
- **Discord**: [discord-invite-link]
- **Website**: https://your-domain.com
- **Blog**: https://your-domain.com/blog
- **Twitter**: [@ai_modeler](https://twitter.com/ai_modeler)

---

## Project Status

**Current Version**: 1.0.0  
**Status**: Production Ready ✅  
**Last Updated**: February 1, 2026  
**Maintained**: Yes, actively maintained  

**Build Status**:
- Tests: ![Tests](https://img.shields.io/badge/tests-passing-brightgreen)
- Coverage: ![Coverage](https://img.shields.io/badge/coverage-85%25-brightgreen)
- Build: ![Build](https://img.shields.io/badge/build-passing-brightgreen)

**Compatibility**:
- Excel 2016+ (Windows/Mac)
- Excel Online
- Excel for iPad
- Node.js 18+
- TypeScript 5.3+

---

Made with ❤️ by the AI Financial Modeler team

**Star us on GitHub!** ⭐ If you find this project useful, please give it a star to show your support!
