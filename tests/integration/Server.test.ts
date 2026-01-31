/**
 * Server Integration Tests
 * 
 * Tests Express server initialization, middleware stack, and Socket.io setup
 */

import request from 'supertest';

// Mock Redis before importing server
const mockRedisInstances: any[] = [];

jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => {
    const instance = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      setex: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
      quit: jest.fn().mockResolvedValue('OK'),
      disconnect: jest.fn().mockResolvedValue(undefined),
      ping: jest.fn().mockResolvedValue('PONG'),
      info: jest.fn().mockResolvedValue(''),
      keys: jest.fn().mockResolvedValue([]),
      flushall: jest.fn().mockResolvedValue('OK'),
      on: jest.fn(),
      status: 'ready',
    };
    mockRedisInstances.push(instance);
    return instance;
  });
});

// Mock Google AI to prevent actual API calls
jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContentStream: jest.fn(),
    }),
  })),
}));

import { app, httpServer, io } from '../../src/server/index';

describe('Express Server', () => {
  afterAll(async () => {
    // Close Socket.io first
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
    
    // Close HTTP server
    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve());
    });
    
    // Disconnect all Redis mock instances
    for (const instance of mockRedisInstances) {
      await instance.quit();
    }
    
    // Give a moment for cleanup
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  describe('Server Initialization', () => {
    it('should initialize Express app', () => {
      expect(app).toBeDefined();
    });

    it('should initialize HTTP/HTTPS server', () => {
      expect(httpServer).toBeDefined();
    });

    it('should initialize Socket.io server', () => {
      expect(io).toBeDefined();
    });
  });

  describe('Root Endpoint', () => {
    it('should return API information', async () => {
      const response = await request(app).get('/');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('name', 'AI Financial Modeler API');
      expect(response.body).toHaveProperty('version', '1.0.0');
      expect(response.body).toHaveProperty('status', 'running');
      expect(response.body).toHaveProperty('endpoints');
      expect(response.body.endpoints).toHaveProperty('health', '/api/health');
      expect(response.body.endpoints).toHaveProperty('chat', '/api/chat');
    });
  });

  describe('Health Check Endpoint', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app).get('/unknown-route');

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Security Middleware', () => {
    it('should include security headers', async () => {
      const response = await request(app).get('/');

      // Helmet headers
      expect(response.headers).toHaveProperty('x-content-type-options', 'nosniff');
      expect(response.headers).toHaveProperty('x-frame-options');
      expect(response.headers).toHaveProperty('x-xss-protection');
    });

    it('should include CORS headers', async () => {
      const response = await request(app)
        .get('/')
        .set('Origin', 'https://localhost:3000');

      expect(response.headers).toHaveProperty('access-control-allow-origin');
    });
  });

  describe('Body Parser Middleware', () => {
    it('should parse JSON body', async () => {
      const response = await request(app)
        .post('/api/health')
        .send({ test: 'data' })
        .set('Content-Type', 'application/json');

      // Should not error on JSON parsing
      expect(response.status).not.toBe(400);
    });

    it('should reject oversized requests', async () => {
      const largePayload = 'x'.repeat(11 * 1024 * 1024); // 11MB (over 10MB limit)
      
      const response = await request(app)
        .post('/api/health')
        .send({ data: largePayload })
        .set('Content-Type', 'application/json');

      expect(response.status).toBe(413);
    });
  });

  describe('Error Handler', () => {
    it('should handle errors gracefully', async () => {
      // Try to access a route that requires auth without token
      const response = await request(app)
        .post('/api/chat')
        .send({ message: { content: 'test' } });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });
  });
});

describe('Socket.io Server', () => {
  it('should be configured with CORS', () => {
    const serverOptions = (io as any).opts;
    expect(serverOptions).toHaveProperty('cors');
    expect(serverOptions.cors).toHaveProperty('origin');
  });

  it('should support websocket and polling transports', () => {
    const serverOptions = (io as any).opts;
    expect(serverOptions).toHaveProperty('transports');
    expect(serverOptions.transports).toContain('websocket');
    expect(serverOptions.transports).toContain('polling');
  });

  it('should have ping/pong configuration', () => {
    const serverOptions = (io as any).opts;
    expect(serverOptions).toHaveProperty('pingTimeout');
    expect(serverOptions).toHaveProperty('pingInterval');
    expect(serverOptions.pingTimeout).toBe(60000);
    expect(serverOptions.pingInterval).toBe(25000);
  });
});
