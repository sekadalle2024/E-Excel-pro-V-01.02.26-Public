/**
 * Chat API Routes
 * 
 * Handles chat message processing with LangGraph workflow integration
 * Supports both REST API and WebSocket streaming
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { LLMService } from '../services/LLMService';
import { SecurityValidator } from '../services/SecurityValidator';
import { CacheService } from '../services/CacheService';
import { createFinancialWorkflow, streamWorkflow } from '../agents/workflow';
import { 
  asyncHandler, 
  AppError, 
  logger,
  authenticateJWT,
  userRateLimiter,
  AuthenticatedRequest,
} from '../middleware';
import { AgentState } from '../../shared/types/agent';

const router = Router();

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

/**
 * POST /api/chat
 * 
 * Process a chat message through the LangGraph workflow
 * Returns streaming response with workflow progress
 */
router.post(
  '/chat',
  authenticateJWT,
  userRateLimiter,
  asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const authReq = req as AuthenticatedRequest;
    
    // Validate request body
    const validationResult = ChatRequestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Invalid request body',
        400,
        validationResult.error.errors
      );
    }

    const { message, context } = validationResult.data;

    logger.info('Chat request received', {
      userId: authReq.user?.userId,
      conversationId: message.conversationId,
      contentLength: message.content.length,
    });

    // Check cache for similar requests
    const cacheKey = `chat:${message.conversationId}:${message.content}`;
    const cachedResponse = await cacheService.getCachedResponse(cacheKey);

    if (cachedResponse) {
      logger.info('Returning cached response', { cacheKey });
      res.json({
        success: true,
        cached: true,
        response: JSON.parse(cachedResponse),
      });
      return;
    }

    // Set up SSE headers for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendEvent = (event: string, data: any) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      // Execute workflow with streaming
      const finalState = await streamWorkflow(
        workflow,
        message.content,
        context,
        (nodeName: string, nodeState: Partial<AgentState>) => {
          // Send progress updates
          sendEvent('progress', {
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
        sendEvent('error', {
          error: finalState.error,
          timestamp: new Date().toISOString(),
        });
        res.end();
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

      sendEvent('complete', response);
      res.end();

      // Cache the response
      await cacheService.cacheResponse(cacheKey, JSON.stringify(response), { ttl: 3600 });

      logger.info('Chat request completed', {
        userId: authReq.user?.userId,
        conversationId: message.conversationId,
        retryCount: finalState.retryCount,
        hasCode: !!response.code,
      });

    } catch (error: any) {
      logger.error('Chat request failed', {
        userId: authReq.user?.userId,
        conversationId: message.conversationId,
        error: error.message,
        stack: error.stack,
      });

      sendEvent('error', {
        error: error.message || 'Internal server error',
        timestamp: new Date().toISOString(),
      });
      res.end();
    }
  })
);

/**
 * POST /api/chat/validate
 * 
 * Validate generated code without executing workflow
 * Useful for pre-validation before execution
 */
router.post(
  '/chat/validate',
  authenticateJWT,
  userRateLimiter,
  asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { code } = req.body;

    if (!code || typeof code !== 'string') {
      throw new AppError('VALIDATION_ERROR', 'Code is required', 400);
    }

    // Check cache
    const cacheKey = `validation:${code}`;
    const cachedResult = await cacheService.getCachedValidation(cacheKey);

    if (cachedResult) {
      res.json({
        success: true,
        cached: true,
        validation: JSON.parse(cachedResult),
      });
      return;
    }

    // Validate code
    const validationResult = securityValidator.validate(code);

    // Cache result
    await cacheService.cacheValidation(cacheKey, JSON.stringify(validationResult), { ttl: 86400 });

    res.json({
      success: true,
      cached: false,
      validation: validationResult,
    });
  })
);

export default router;
