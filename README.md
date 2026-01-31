# AI Financial Modeler

An AI-powered Excel Add-in that enables financial analysts to create sophisticated financial models (DCF, LBO, scenario analysis) through natural language conversation.

## Features

- 🤖 **Natural Language Interface**: Create complex financial models by describing what you need
- 📊 **Financial Modeling**: DCF, LBO, scenario analysis, and sensitivity analysis
- 🔒 **Secure Code Execution**: Sandboxed Office.js code execution with security validation
- ⚡ **Real-time Streaming**: WebSocket-based streaming responses with LangGraph workflow
- 🔄 **Smart Caching**: Redis-based caching for improved performance
- 🔑 **API Key Rotation**: Automatic rotation of Google AI API keys to handle rate limits
- 📈 **Performance Monitoring**: Built-in latency tracking and performance metrics

## Architecture

- **Frontend**: React 18 + TypeScript + Fluent UI + Office.js
- **Backend**: Node.js + Express + Socket.io + LangGraph
- **LLM**: Google Gemini 2.5 Flash with key rotation
- **Cache**: Redis for LLM responses and validation results
- **Security**: Helmet, CORS, JWT authentication, code sanitization

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Redis server (for caching)
- OpenSSL (for generating development certificates)
- Microsoft Excel (Desktop or Online)
- Google AI API keys (get from https://aistudio.google.com/app/apikey)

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
npm run dev                 # Start both frontend and backend
npm run dev:frontend        # Start Vite dev server only
npm run dev:backend         # Start Express server only

# Building
npm run build              # Build both frontend and backend
npm run build:frontend     # Build frontend only
npm run build:backend      # Build backend only

# Testing
npm test                   # Run all tests with coverage
npm run test:watch         # Run tests in watch mode
npm run test:e2e           # Run Playwright e2e tests

# Linting
npm run lint               # Run ESLint

# Office Add-in
npm run sideload           # Sideload add-in to Excel
npm run sideload:clear     # Clear sideloaded add-in

# Production
npm start                  # Start production server

# Utilities
npm run generate-certs     # Generate HTTPS certificates
npm run redis:clear        # Clear Redis cache
npm run docker:up          # Start Docker services
npm run docker:down        # Stop Docker services
npm run docker:logs        # View Docker logs
```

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

```bash
npm run build
```

This creates:
- `dist/server/` - Compiled backend code
- `dist/taskpane/` - Bundled frontend assets

### Environment Variables

Ensure all production environment variables are set:

```env
NODE_ENV=production
PORT=3001
GOOGLE_AI_KEY_1=<production-key>
REDIS_URL=<production-redis-url>
JWT_SECRET=<strong-secret>
FRONTEND_URL=<production-frontend-url>
```

### Docker Deployment

```bash
docker-compose up -d
```

See `docker-compose.yml` for configuration.

### HTTPS in Production

In production, use a reverse proxy (nginx, Caddy) to handle HTTPS:

```nginx
server {
    listen 443 ssl http2;
    server_name api.example.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## Performance

Target performance metrics (Requirements 12.x):

- **LangGraph Workflow**: <2s (95th percentile)
- **Office.js Execution**: <500ms (for 100 cells)
- **WebSocket Latency**: <100ms
- **Cache Hit Rate**: >60%

Monitor performance:
```bash
curl https://localhost:3001/api/admin/key-pool-status
```

## Security

### Code Execution Security

All generated code is validated before execution:
- Forbidden patterns blocked (eval, Function, require, import)
- Office.js API whitelist enforced
- Maximum context.sync() calls limited
- Excel.run() wrapper required

### API Security

- Helmet middleware for security headers
- CORS configured for allowed origins
- Rate limiting (100 req/min per user)
- JWT authentication required
- Input validation with Zod schemas
- Request size limits

### Content Security Policy

CSP headers are configured to allow Office.js while blocking XSS:

```javascript
script-src: 'self', 'unsafe-inline', https://appsforoffice.microsoft.com
connect-src: 'self', wss://localhost:3001, https://generativelanguage.googleapis.com
```

## Troubleshooting

### HTTPS Certificate Issues

**Problem**: Browser shows "Not Secure" warning

**Solution**: Trust the certificate (see step 3 in Quick Start)

### Redis Connection Failed

**Problem**: `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Solution**: Start Redis server
```bash
docker run -d -p 6379:6379 redis:7-alpine
```

### Rate Limit Errors

**Problem**: `429 Too Many Requests`

**Solution**: Add more Google AI API keys to `.env` or wait for rate limit reset

### Office.js Not Loading

**Problem**: Add-in shows blank taskpane

**Solution**: 
1. Clear Office cache: `npm run sideload:clear`
2. Restart Excel
3. Sideload again: `npm run sideload`

### WebSocket Connection Failed

**Problem**: `WebSocket connection failed`

**Solution**:
1. Ensure backend is running: `npm run dev:backend`
2. Check HTTPS certificates are trusted
3. Verify CORS settings in `.env`

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -am 'Add my feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Submit a pull request

### Code Style

- Follow TypeScript strict mode
- Use ESLint configuration
- Write tests for new features
- Maintain 80%+ coverage

## License

[Your License Here]

## Support

For issues and questions:
- GitHub Issues: [repository-url]/issues
- Documentation: [docs-url]
- Email: support@example.com

## Acknowledgments

- Microsoft Office.js team
- Google AI (Gemini)
- LangChain/LangGraph community
- Open source contributors
