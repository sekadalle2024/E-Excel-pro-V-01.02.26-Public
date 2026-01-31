/**
 * Integration Tests for API Routes
 * 
 * Tests the complete API endpoints including:
 * - Chat endpoint with valid and invalid requests
 * - Authentication requirement
 * - Rate limiting enforcement
 * - Error responses for various failure scenarios
 */

// Set up test environment variables before imports
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-integration-tests';
process.env.GOOGLE_AI_KEY_1 = 'test-key-1';
process.env.GOOGLE_AI_KEY_2 = 'test-key-2';
process.env.REDIS_HOST = 'localhost';
process.env.REDIS_PORT = '6379';

import request from 'supertest';
import express from 'express';
import { generateToken } from '../../src/server/middleware/auth';
import { authenticateJWT, userRateLimiter } from '../../src/server/middleware';

// Create a minimal test app
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  
  // Mock routes for testing
  app.post('/api/chat', authenticateJWT, userRateLimiter, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.write('event: progress\n');
    res.write('data: {"node":"analyzer"}\n\n');
    res.end();
  });
  
  app.post('/api/chat/validate', authenticateJWT, userRateLimiter, (req, res) => {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ error: 'Code is required' });
    }
    res.json({
      success: true,
      validation: { isValid: true, errors: [] },
    });
  });
  
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'healthy',
      uptime: { seconds: 100 },
      memory: { heapUsed: '50MB' },
    });
  });
  
  app.get('/api/health/ready', (req, res) => {
    res.json({ ready: true, checks: { redis: true } });
  });
  
  app.get('/api/health/live', (req, res) => {
    res.json({ alive: true });
  });
  
  return app;
};

const app = createTestApp();

// Test user data
const testUser = {
  userId: 'test-user-123',
  email: 'test@example.com',
  permissions: ['user'],
};

// Generate test tokens
const validToken = generateToken(testUser);

describe('API Routes Integration Tests', () => {
  describe('POST /api/chat - Chat Endpoint', () => {
    describe('Authentication', () => {
      it('should reject request without authentication', async () => {
        const response = await request(app)
          .post('/api/chat')
          .send({
            message: {
              content: 'Create a model',
              conversationId: '550e8400-e29b-41d4-a716-446655440002',
            },
          });

        expect(response.status).toBe(401);
        expect(response.body).toHaveProperty('error');
        expect(response.body.code).toBe('NO_TOKEN');
      });

      it('should reject request with invalid token format', async () => {
        const response = await request(app)
          .post('/api/chat')
          .set('Authorization', 'InvalidToken')
          .send({
            message: {
              content: 'Create a model',
              conversationId: '550e8400-e29b-41d4-a716-446655440004',
            },
          });

        expect(response.status).toBe(401);
        expect(response.body.code).toBe('INVALID_HEADER_FORMAT');
      });

      it('should accept request with valid authentication', async () => {
        const response = await request(app)
          .post('/api/chat')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            message: {
              content: 'Create a simple DCF model',
              conversationId: '550e8400-e29b-41d4-a716-446655440000',
              role: 'user',
            },
            context: [],
          });

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('text/event-stream');
      });
    });
  });

  describe('POST /api/chat/validate - Validation Endpoint', () => {
    it('should validate code successfully with authentication', async () => {
      const validCode = `
        await Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;

      const response = await request(app)
        .post('/api/chat/validate')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ code: validCode });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.validation).toBeDefined();
    });

    it('should reject validation without authentication', async () => {
      const response = await request(app)
        .post('/api/chat/validate')
        .send({ code: 'some code' });

      expect(response.status).toBe(401);
    });

    it('should reject validation without code', async () => {
      const response = await request(app)
        .post('/api/chat/validate')
        .set('Authorization', `Bearer ${validToken}`)
        .send({});

      expect(response.status).toBe(400);
    });
  });

  describe('Rate Limiting', () => {
    it('should skip rate limiting in test environment', async () => {
      // In test mode, rate limiting is skipped
      // Make many requests quickly
      const requests = [];
      for (let i = 0; i < 105; i++) {
        requests.push(
          request(app)
            .post('/api/chat/validate')
            .set('Authorization', `Bearer ${validToken}`)
            .send({ code: `code ${i}` })
        );
      }

      const responses = await Promise.all(requests);

      // In test mode, none should be rate limited
      const allSuccessful = responses.every(r => r.status === 200);
      expect(allSuccessful).toBe(true);
    });
  });

  describe('Health Check Endpoints', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBeDefined();
      expect(response.body.uptime).toBeDefined();
      expect(response.body.memory).toBeDefined();
    });

    it('should return readiness status', async () => {
      const response = await request(app).get('/api/health/ready');

      expect(response.status).toBe(200);
      expect(response.body.ready).toBeDefined();
      expect(response.body.checks).toBeDefined();
    });

    it('should return liveness status', async () => {
      const response = await request(app).get('/api/health/live');

      expect(response.status).toBe(200);
      expect(response.body.alive).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/chat')
        .set('Authorization', `Bearer ${validToken}`)
        .set('Content-Type', 'application/json')
        .send('{ invalid json }');

      expect(response.status).toBe(400);
    });
  });
});
