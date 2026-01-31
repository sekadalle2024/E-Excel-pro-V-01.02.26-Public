/**
 * WebSocket Handlers
 * 
 * Socket.io event handlers for real-time chat communication
 * Integrates with LangGraph workflow for streaming responses
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { LLMService } from '../services/LLMService';
import { SecurityValidator } from '../services/SecurityValidator';
import { CacheService } from '../services/CacheService';
import { createFinancialWorkflow, streamWorkflow } from '../agents/workflow';
import { logger } from '../middleware';
import { AgentState } from '../../shared/types/agent';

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
].filter((key): key is string => !!key);

// Initialize services
const llmService = new LLMService(GOOGLE_AI_KEYS);
const securityValidator = new SecurityValidator();
const cacheService = new CacheService();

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
          socketId: socket.id,
          ip: socket.handshake.address,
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
        socketId: socket.id,
        userId: decoded.userId,
      });

      next();
    } catch (error: any) {
      logger.error('WebSocket authentication failed', {
        socketId: socket.id,
        error: error.message,
      });
      next(new Error('Authentication failed'));
    }
  });

  // Connection handler
  io.on('connection', (socket: Socket) => {
    const authSocket = socket as AuthenticatedSocket;

    logger.info('WebSocket client connected', {
      socketId: socket.id,
      userId: authSocket.userId,
    });

    // Send welcome message
    socket.emit('connected', {
      message: 'Connected to AI Financial Modeler',
      socketId: socket.id,
      timestamp: new Date().toISOString(),
    });

    // Handle chat messages
    socket.on('chat:message', async (data: any) => {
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
          socketId: socket.id,
          userId: authSocket.userId,
          conversationId: message.conversationId,
          contentLength: message.content.length,
        });

        // Check cache
        const cacheKey = `chat:${message.conversationId}:${message.content}`;
        const cachedResponse = await cacheService.getCachedResponse(cacheKey);

        if (cachedResponse) {
          logger.info('Returning cached response via WebSocket', { cacheKey });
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
        await cacheService.cacheResponse(cacheKey, JSON.stringify(response), { ttl: 3600 });

        logger.info('Chat message processed via WebSocket', {
          socketId: socket.id,
          userId: authSocket.userId,
          conversationId: message.conversationId,
          retryCount: finalState.retryCount,
          hasCode: !!response.code,
        });

      } catch (error: any) {
        logger.error('WebSocket chat message processing failed', {
          socketId: socket.id,
          userId: authSocket.userId,
          error: error.message,
          stack: error.stack,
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
        logger.error('WebSocket validation failed', {
          socketId: socket.id,
          error: error.message,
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
        socketId: socket.id,
        userId: authSocket.userId,
        reason,
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error('WebSocket error', {
        socketId: socket.id,
        userId: authSocket.userId,
        error: error.message,
      });
    });
  });

  logger.info('WebSocket handlers initialized');
}
