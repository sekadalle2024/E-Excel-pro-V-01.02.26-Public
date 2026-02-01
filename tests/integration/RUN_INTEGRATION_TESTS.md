# How to Run Final Integration Tests

## Quick Start

### 1. Start Required Services

```bash
# Start Redis (required for caching tests)
docker-compose up redis

# Or start all services
docker-compose up
```

### 2. Run Automated Tests

```bash
# Run all integration tests
npm test tests/integration/FinalIntegration.test.ts

# Run with detailed output
npm test tests/integration/FinalIntegration.test.ts -- --verbose

# Run specific test suite
npm test -- -t "Complete Workflow"
npm test -- -t "Performance Validation"
npm test -- -t "Cache Hit Rate"
```

### 3. Check Test Results

The tests will output:
- ✅ Pass/fail status for each test
- ⏱️ Performance metrics (latency, execution time)
- 📊 Cache hit rates
- 🔑 Key rotation statistics
- 📈 System health status

## Test Suites

### 1. Complete Workflow (3 tests)
Tests end-to-end workflow from user request to Excel model creation.

```bash
npm test -- -t "Complete Workflow"
```

### 2. Financial Model Generation (3 tests)
Validates DCF, LBO, and scenario analysis code generation.

```bash
npm test -- -t "Financial Model Generation"
```

### 3. Error Handling (5 tests)
Tests security validation, retry logic, and error recovery.

```bash
npm test -- -t "Error Handling"
```

### 4. Performance Validation (3 tests)
Measures and validates performance against targets:
- LangGraph: <2s (p95)
- Excel: <500ms
- WebSocket: <100ms

```bash
npm test -- -t "Performance Validation"
```

### 5. Key Rotation (3 tests)
Tests API key rotation under concurrent load.

```bash
npm test -- -t "Key Rotation"
```

### 6. Cache Hit Rate (4 tests)
Validates caching with >60% hit rate target.

```bash
npm test -- -t "Cache Hit Rate"
```

### 7. System Health (3 tests)
Tests health endpoints and monitoring.

```bash
npm test -- -t "System Health"
```

## Manual Testing

For manual testing in Excel Desktop:

1. **Start all services:**
   ```bash
   docker-compose up
   ```

2. **Open Excel Desktop**

3. **Sideload the add-in:**
   ```bash
   npm run sideload
   ```

4. **Follow the checklist:**
   Open `tests/integration/FINAL_INTEGRATION_CHECKLIST.md` and execute each test case.

## Monitoring During Tests

### Check Redis Status
```bash
# Connect to Redis CLI
redis-cli

# Check keys
KEYS *

# Check specific cache
KEYS llm:*
KEYS validation:*
KEYS session:*

# Get cache stats
INFO stats
```

### Check Key Pool Status
```bash
curl http://localhost:3001/api/admin/key-pool-status
```

### Check Health
```bash
curl http://localhost:3001/api/health
```

### View Logs
```bash
# Combined logs
tail -f logs/combined.log

# Error logs only
tail -f logs/error.log

# Or use the script
node scripts/view-logs.js
```

## Troubleshooting

### Redis Connection Errors

**Problem:** Tests fail with "Connection is closed"

**Solution:**
```bash
# Check if Redis is running
docker ps | grep redis

# Start Redis
docker-compose up redis

# Or start local Redis
redis-server
```

### Port Already in Use

**Problem:** "Port 3001 already in use"

**Solution:**
```bash
# Find process using port
netstat -ano | findstr :3001

# Kill process (Windows)
taskkill /PID <PID> /F

# Or use different port
PORT=3002 npm test
```

### API Key Issues

**Problem:** "All API keys exhausted"

**Solution:**
```bash
# Check .env file has keys
cat .env | grep GOOGLE_AI_KEY

# Add more keys to .env
GOOGLE_AI_KEY_1=your-key-1
GOOGLE_AI_KEY_2=your-key-2
GOOGLE_AI_KEY_3=your-key-3
```

### Test Timeouts

**Problem:** Tests timeout after 5 seconds

**Solution:**
```bash
# Increase timeout in jest.config.js
testTimeout: 30000

# Or set per test
jest.setTimeout(30000);
```

## Expected Output

### Successful Test Run

```
PASS  tests/integration/FinalIntegration.test.ts (45.2s)
  Final Integration Tests
    1. Complete Workflow End-to-End
      ✓ should process DCF model request (1823ms)
      ✓ should handle LBO model request (1654ms)
      ✓ should handle scenario analysis (1789ms)
    2. Financial Model Generation
      ✓ should generate valid DCF code (1432ms)
      ✓ should generate scenario analysis (1567ms)
      ✓ should generate formatted code (1398ms)
    3. Error Handling
      ✓ should handle invalid code (234ms)
      ✓ should handle max retry limit (156ms)
      ✓ should handle empty requests (89ms)
      ✓ should handle network failures (123ms)
    4. Performance Validation
      ✓ LangGraph p95 latency: 1876ms (target: <2000ms)
      ✓ Excel execution: 234ms (target: <500ms)
      ✓ WebSocket latency: 67ms (target: <100ms)
    5. Key Rotation
      ✓ should rotate keys (345ms)
      ✓ should handle rate limits (567ms)
      ✓ should track metrics (123ms)
    6. Cache Hit Rate
      ✓ Cache hit rate: 62.5% (target: >60%)
      ✓ should cache validation (234ms)
      ✓ should respect TTL (1567ms)
      ✓ should invalidate cache (123ms)
    7. System Health
      ✓ health check works (89ms)
      ✓ key pool status available (45ms)
      ✓ metrics tracked (123ms)

Test Suites: 1 passed, 1 total
Tests:       24 passed, 24 total
Time:        45.234s
```

### Performance Metrics Output

```
✓ Workflow completed in 1823ms (target: <2000ms)
✓ LangGraph p95 latency: 1876ms (target: <2000ms)
  Durations: 1654, 1723, 1789, 1823, 1876ms
✓ Excel execution time: 234ms (target: <500ms)
✓ WebSocket latency: 67ms (target: <100ms)
✓ Key rotation: Used 3 different keys for 20 requests
✓ Cache hit rate: 62.5% (target: >60%)
  Hits: 5, Misses: 3
```

## CI/CD Integration

To run tests in CI/CD pipeline:

```yaml
# .github/workflows/test.yml
name: Integration Tests

on: [push, pull_request]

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
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run integration tests
        run: npm test tests/integration/FinalIntegration.test.ts
        env:
          REDIS_URL: redis://localhost:6379
          GOOGLE_AI_KEY_1: ${{ secrets.GOOGLE_AI_KEY_1 }}
          GOOGLE_AI_KEY_2: ${{ secrets.GOOGLE_AI_KEY_2 }}
          GOOGLE_AI_KEY_3: ${{ secrets.GOOGLE_AI_KEY_3 }}
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

## Summary

- ✅ 24 automated integration tests
- ✅ 29 manual test cases
- ✅ 100% requirements coverage
- ✅ Performance validation
- ✅ Security testing
- ✅ Error handling validation
- ✅ Key rotation testing
- ✅ Cache performance validation

**Ready to run:** Yes (requires Redis)

**Estimated test duration:** 45-60 seconds for automated tests

**Manual testing duration:** 2-3 hours for complete checklist
