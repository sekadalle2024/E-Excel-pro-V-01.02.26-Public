/**
 * Express Server with Socket.io
 * 
 * Main server entry point for the AI Financial Modeler backend
 * Integrates Express REST API with Socket.io WebSocket support
 */

import express, { Express, Request, Response } from 'express';
import { createServer } from 'http';
import { createServer as createHttpsServer, Server as HttpsServer } from 'https';
import { Server as HttpServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import {
  helmetMiddleware,
  corsMiddleware,
  additionalSecurityHeaders,
  trustProxyMiddleware,
  sanitizeInput,
  requestSizeLimiter,
  compressionMiddleware,
  compressionHeaders,
  errorHandler,
  notFoundHandler,
  setupUnhandledRejectionHandler,
  setupUncaughtExceptionHandler,
  logger,
} from './middleware/index.js';
import { chatRoutes, healthRoutes, adminRoutes } from './routes/index.js';
import { setupWebSocketHandlers } from './websocket/index.js';

// Load environment variables
dotenv.config();

// Setup global error handlers
setupUnhandledRejectionHandler();
setupUncaughtExceptionHandler();

// Initialize Express app
const app: Express = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Create HTTP or HTTPS server based on environment
let httpServer: HttpServer | HttpsServer;
let isHttpsEnabled = false;

if (NODE_ENV === 'development') {
  // Try to use HTTPS in development if certificates exist
  const certPath = './certs/localhost.crt';
  const keyPath = './certs/localhost.key';
  
  if (existsSync(certPath) && existsSync(keyPath)) {
    try {
      const httpsOptions = {
        key: readFileSync(keyPath),
        cert: readFileSync(certPath),
      };
      httpServer = createHttpsServer(httpsOptions, app);
      isHttpsEnabled = true;
      logger.info('HTTPS server configured with self-signed certificates');
    } catch (error: any) {
      logger.warn('Failed to load HTTPS certificates, falling back to HTTP', {
        error: error.message,
      });
      httpServer = createServer(app);
    }
  } else {
    logger.warn('HTTPS certificates not found, using HTTP. Run "npm run generate-certs" to create certificates.');
    httpServer = createServer(app);
  }
} else {
  // Production: Use HTTP (reverse proxy like nginx handles HTTPS)
  httpServer = createServer(app);
}

// Initialize Socket.io
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'https://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Trust proxy (for rate limiting behind load balancer)
app.use(trustProxyMiddleware);

// Compression middleware (should be early in the chain)
app.use(compressionMiddleware);
app.use(compressionHeaders);

// Security middleware
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(additionalSecurityHeaders);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request size limiter (10MB = 10240KB)
app.use(requestSizeLimiter(10240));

// Input sanitization
app.use(sanitizeInput);

// Request logging
app.use((req: Request, res: Response, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('HTTP Request', {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration,
      durationMs: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
  });
  
  next();
});

// API Routes
app.use('/api', chatRoutes);
app.use('/api', healthRoutes);
app.use('/api/admin', adminRoutes);

// Root endpoint
app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'AI Financial Modeler API',
    version: '1.0.0',
    status: 'running',
    environment: NODE_ENV,
    endpoints: {
      health: '/api/health',
      chat: '/api/chat',
      admin: '/api/admin/*',
    },
  });
});

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Setup WebSocket handlers
setupWebSocketHandlers(io);

// Start server
if (NODE_ENV !== 'test') {
  const protocol = isHttpsEnabled ? 'https' : 'http';
  const wsProtocol = isHttpsEnabled ? 'wss' : 'ws';
  
  httpServer.listen(PORT, () => {
    logger.info(`🚀 Server started`, {
      port: PORT,
      protocol,
      environment: NODE_ENV,
      nodeVersion: process.version,
    });
    logger.info(`📡 WebSocket server ready on ${wsProtocol}://localhost:${PORT}`);
    logger.info(`🏥 Health check available at ${protocol}://localhost:${PORT}/api/health`);
    
    if (NODE_ENV === 'development' && !isHttpsEnabled) {
      logger.warn('⚠️  Running in HTTP mode. For HTTPS, generate certificates with: npm run generate-certs');
    }
  });
}

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`${signal} received, starting graceful shutdown`);

  // Close HTTP server
  httpServer.close(() => {
    logger.info('HTTP server closed');
  });

  // Close Socket.io connections
  io.close(() => {
    logger.info('Socket.io server closed');
  });

  // Give time for cleanup
  setTimeout(() => {
    logger.info('Forcing shutdown');
    process.exit(0);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Export for testing
export { app, httpServer, io };
