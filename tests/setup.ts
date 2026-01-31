/**
 * Jest test setup file
 * Runs before all tests
 */

// Setup test environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.JWT_SECRET = 'test-secret-key';
process.env.REDIS_URL = 'redis://localhost:6379';

// Mock Google AI API keys for testing
process.env.GOOGLE_AI_KEY_1 = 'test-key-1';
process.env.GOOGLE_AI_KEY_2 = 'test-key-2';
process.env.GOOGLE_AI_KEY_3 = 'test-key-3';

// Mock frontend URL
process.env.FRONTEND_URL = 'https://localhost:3000';

// Disable performance monitoring in tests
process.env.ENABLE_PERFORMANCE_MONITORING = 'false';

// Add any global test setup here
