/**
 * WebSocket Handlers
 * 
 * Socket.io event handlers for real-time chat communication
 * Integrates with LangGraph workflow for streaming responses
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { LLMService } from '../services/LLMService.js';
import { SecurityValidator } from '../services/SecurityValidator.js';
import { SQLiteCacheService } from '../services/SQLiteCacheService.js';
import { createFinancialWorkflow, streamWorkflow } from '../agents/workflow.js';
import { logger } from '../services/Logger.js';
import { AgentState } from '../../shared/types/agent.js';

// Get API keys from environment
const GOOGLE_AI_KEYS = [
  process.env.GOOGLE_AI_KEY_1,
  process.env.GOOGLE_AI_KEY_2,
  process.env.GOOGLE_AI_KEY_3,
  process.env.GOOGLE_AI_KEY_4,
  process.env.GOOGLE_AI_KEY_5,
  process.env.GOOGLE_AI_KEY_6,
  process.env.GOOGLE_AI_KEY_7,
  process.env.GOOGLE_AI_KEY_8,
  process.env.GOOGLE_AI_KEY_9,
  process.env.GOOGLE_AI_KEY_10,
  process.env.GOOGLE_AI_KEY_11,
].filter((key): key is string => !!key);

// Initialize services
const llmService = new LLMService(GOOGLE_AI_KEYS);
const securityValidator = new SecurityValidator();
const cacheService = new SQLiteCacheService();

// Create workflow instance
const workflow = createFinancialWorkflow(llmService, securityValidator);

// Validation schemas
const ChatMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  conversationId: z.string().uuid(),
  role: z.enum(['user', 'assistant', 'system']).optional().default('user'),
});

const ChatRequestSchema = z.object({
  message: ChatMessageSchema,
  context: z.array(z.any()).optional().default([]),
});

interface AuthenticatedSocket extends Socket {
  userId?: string;
  email?: string;
}

/**
 * Setup WebSocket event handlers
 */
export function setupWebSocketHandlers(io: SocketIOServer): void {
  // Authentication middleware
  io.use(async (socket: Socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        logger.warn('WebSocket connection attempt without token', {
          metadata: {
            socketId: socket.id,
            ip: socket.handshake.address,
          },
        });
        return next(new Error('Authentication required'));
      }

      // Verify JWT token
      const jwtSecret = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';
      const decoded = jwt.verify(token, jwtSecret) as any;

      // Attach user info to socket
      const authSocket = socket as AuthenticatedSocket;
      authSocket.userId = decoded.userId;
      authSocket.email = decoded.email;

      logger.info('WebSocket authenticated', {
        userId: decoded.userId,
        metadata: {
          socketId: socket.id,
        },
      });

      next();
    } catch (error: any) {
      logger.error('WebSocket authentication failed', error, {
        metadata: {
          socketId: socket.id,
        },
      });
      next(new Error('Authentication failed'));
    }
  });

  // Connection handler
  io.on('connection', (socket: Socket) => {
    const authSocket = socket as AuthenticatedSocket;

    logger.info('WebSocket client connected', {
      userId: authSocket.userId,
      metadata: {
        socketId: socket.id,
      },
    });

    // Send welcome message
    socket.emit('connected', {
      message: 'Connected to AI Financial Modeler',
      socketId: socket.id,
      timestamp: new Date().toISOString(),
    });

    // Handle chat messages
    socket.on('chat:message', async (data: any) => {
      const messageStartTime = Date.now();
      
      try {
        // Validate request
        const validationResult = ChatRequestSchema.safeParse(data);

        if (!validationResult.success) {
          socket.emit('chat:error', {
            error: 'Invalid message format',
            details: validationResult.error.errors,
            timestamp: new Date().toISOString(),
          });
          return;
        }

        const { message, context } = validationResult.data;

        logger.info('Chat message received via WebSocket', {
          userId: authSocket.userId,
          operation: 'websocket_message',
          metadata: {
            socketId: socket.id,
            conversationId: message.conversationId,
            contentLength: message.content.length,
          },
        });

        // Check cache
        const cacheKey = `chat:${message.conversationId}:${message.content}`;
        const cachedResponse = await logger.measureAsync(
          'cache_operation',
          async () => await cacheService.getCachedResponse(cacheKey),
          { userId: authSocket.userId, operation: 'cache_get' }
        );

        if (cachedResponse) {
          const messageDuration = Date.now() - messageStartTime;
          logger.trackPerformance({
            operation: 'websocket_message',
            duration: messageDuration,
            timestamp: new Date(),
            context: { 
              userId: authSocket.userId, 
              metadata: { cached: true },
            },
          });
          
          logger.info('Returning cached response via WebSocket', { 
            userId: authSocket.userId,
            metadata: { cacheKey } 
          });
          
          socket.emit('chat:complete', {
            cached: true,
            response: JSON.parse(cachedResponse),
            timestamp: new Date().toISOString(),
          });
          return;
        }

        // Execute workflow with streaming
        const finalState = await streamWorkflow(
          workflow,
          message.content,
          context,
          (nodeName: string, nodeState: Partial<AgentState>) => {
            // Send progress updates
            socket.emit('chat:progress', {
              node: nodeName,
              timestamp: new Date().toISOString(),
              state: {
                hasIntent: !!nodeState.financialIntent,
                hasCode: !!nodeState.generatedCode,
                isValid: nodeState.validationResult?.isValid,
                retryCount: nodeState.retryCount,
              },
            });
          }
        );

        // Check for errors
        if (finalState.error) {
          socket.emit('chat:error', {
            error: finalState.error,
            timestamp: new Date().toISOString(),
          });
          return;
        }

        // Send final result
        const response = {
          conversationId: message.conversationId,
          code: finalState.optimizedCode || finalState.generatedCode,
          intent: finalState.financialIntent,
          validation: finalState.validationResult,
          metadata: {
            retryCount: finalState.retryCount,
            workflowDuration: finalState.metadata?.workflowEndTime
              ? new Date(finalState.metadata.workflowEndTime).getTime() -
                new Date(finalState.metadata.workflowStartTime).getTime()
              : undefined,
          },
        };

        socket.emit('chat:complete', {
          cached: false,
          response,
          timestamp: new Date().toISOString(),
        });

        // Cache the response
        await logger.measureAsync(
          'cache_operation',
          async () => await cacheService.cacheResponse(cacheKey, JSON.stringify(response), { ttl: 3600 }),
          { userId: authSocket.userId, operation: 'cache_set' }
        );

        // Track message performance
        const messageDuration = Date.now() - messageStartTime;
        logger.trackPerformance({
          operation: 'websocket_message',
          duration: messageDuration,
          timestamp: new Date(),
          context: { 
            userId: authSocket.userId, 
            metadata: {
              cached: false,
              retryCount: finalState.retryCount,
            },
          },
        });

        logger.info('Chat message processed via WebSocket', {
          userId: authSocket.userId,
          operation: 'websocket_message_complete',
          metadata: {
            socketId: socket.id,
            conversationId: message.conversationId,
            retryCount: finalState.retryCount,
            hasCode: !!response.code,
            duration: messageDuration,
          },
        });

      } catch (error: any) {
        logger.error('WebSocket chat message processing failed', error, {
          userId: authSocket.userId,
          operation: 'websocket_message',
          metadata: {
            socketId: socket.id,
          },
        });

        socket.emit('chat:error', {
          error: error.message || 'Internal server error',
          timestamp: new Date().toISOString(),
        });
      }
    });

    // Handle validation requests
    socket.on('chat:validate', async (data: any) => {
      try {
        const { code } = data;

        if (!code || typeof code !== 'string') {
          socket.emit('validation:error', {
            error: 'Code is required',
            timestamp: new Date().toISOString(),
          });
          return;
        }

        // Check cache
        const cacheKey = `validation:${code}`;
        const cachedResult = await cacheService.getCachedValidation(cacheKey);

        if (cachedResult) {
          socket.emit('validation:result', {
            cached: true,
            validation: cachedResult,
            timestamp: new Date().toISOString(),
          });
          return;
        }

        // Validate code
        const validationResult = securityValidator.validate(code);

        // Cache result
        await cacheService.cacheValidation(cacheKey, validationResult, { ttl: 86400 });

        socket.emit('validation:result', {
          cached: false,
          validation: validationResult,
          timestamp: new Date().toISOString(),
        });

      } catch (error: any) {
        logger.error('WebSocket validation failed', error, {
          metadata: {
            socketId: socket.id,
          },
        });

        socket.emit('validation:error', {
          error: error.message || 'Validation failed',
          timestamp: new Date().toISOString(),
        });
      }
    });

    // Handle ping/pong for connection health
    socket.on('ping', () => {
      socket.emit('pong', {
        timestamp: new Date().toISOString(),
      });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info('WebSocket client disconnected', {
        userId: authSocket.userId,
        metadata: {
          socketId: socket.id,
          reason,
        },
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error('WebSocket error', error, {
        userId: authSocket.userId,
        metadata: {
          socketId: socket.id,
        },
      });
    });
  });

  logger.info('WebSocket handlers initialized');
}
