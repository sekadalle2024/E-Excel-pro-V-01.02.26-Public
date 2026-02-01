/**
 * LangGraph Workflow - Financial Agent State Machine
 * 
 * This module defines the complete LangGraph workflow for the AI Financial Modeler.
 * The workflow orchestrates the following nodes:
 * 1. Analyzer - Extracts financial intent from user request
 * 2. Code Generator - Generates Office.js code
 * 3. Validator - Validates code for security and correctness
 * 4. Optimizer - Optimizes code for performance
 * 
 * The workflow includes retry logic for validation failures.
 */

// Type declarations for Node.js globals
declare const console: any;

import { StateGraph, END } from '@langchain/langgraph';
import { AgentState } from '../../shared/types/agent.js';
import { LLMService } from '../services/LLMService.js';
import { SecurityValidator } from '../services/SecurityValidator.js';
import { logger } from '../services/Logger.js';

// Import node functions
import { analyzerNode } from './analyzerNode.js';
import { codeGeneratorNode } from './codeGeneratorNode.js';
import { validatorNode } from './validatorNode.js';
import { optimizerNode } from './optimizerNode.js';

// Import conditional edge logic
import { shouldRetry } from './conditionalEdges.js';

/**
 * Create the Financial Agent workflow
 * 
 * @param llmService - LLM service instance for code generation
 * @param securityValidator - Security validator instance
 * @returns Compiled LangGraph workflow
 */
export function createFinancialWorkflow(
  llmService: LLMService,
  securityValidator: SecurityValidator
) {
  // Define the state graph with AgentState channels
  const workflow = new StateGraph<AgentState>({
    channels: {
      messages: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => [],
      },
      userRequest: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => '',
      },
      financialIntent: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => undefined,
      },
      generatedCode: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => undefined,
      },
      validationResult: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => undefined,
      },
      optimizedCode: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => undefined,
      },
      executionResult: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => undefined,
      },
      retryCount: {
        value: (prev: number, next: number | undefined) => {
          if (next !== undefined) return next;
          return prev;
        },
        default: () => 0,
      },
      error: {
        value: (prev: any, next: any) => (next ? next : prev),
        default: () => undefined,
      },
      metadata: {
        value: (prev: any, next: any) => {
          if (next) {
            return { ...prev, ...next };
          }
          return prev;
        },
        default: () => ({}),
      },
    },
  });

  // Add nodes to the workflow
  
  // Analyzer node - extracts financial intent
  workflow.addNode('analyzer', async (state: AgentState) => {
    const result = await analyzerNode(state, llmService);
    return result;
  });

  // Code Generator node - generates Office.js code
  workflow.addNode('codeGenerator', async (state: AgentState) => {
    const result = await codeGeneratorNode(state, llmService);
    
    // Increment retry count if this is a retry
    if (state.validationResult && !state.validationResult.isValid) {
      return {
        ...result,
        retryCount: state.retryCount + 1,
      };
    }
    
    return result;
  });

  // Validator node - validates generated code
  workflow.addNode('validator', async (state: AgentState) => {
    const result = await validatorNode(state, securityValidator);
    return result;
  });

  // Optimizer node - optimizes validated code
  workflow.addNode('optimizer', async (state: AgentState) => {
    const result = await optimizerNode(state);
    return result;
  });

  // Error handler node
  workflow.addNode('error_handler', async (state: AgentState) => {
    console.error('[ErrorHandler] Workflow failed:', state.error);
    
    const errorMessage = state.error || 'Unknown error occurred';
    const validationErrors = state.validationResult?.errors.map(e => e.message).join('; ') || '';
    
    return {
      error: `Workflow failed: ${errorMessage}${validationErrors ? `. Validation errors: ${validationErrors}` : ''}`,
      metadata: {
        ...state.metadata,
        workflowFailed: true,
        failureTimestamp: new Date().toISOString(),
      },
    };
  });

  // Define edges between nodes
  
  // Set entry point
  workflow.setEntryPoint('analyzer' as any);

  // Analyzer → Code Generator (always)
  workflow.addEdge('analyzer' as any, 'codeGenerator' as any);

  // Code Generator → Validator (always)
  workflow.addEdge('codeGenerator' as any, 'validator' as any);

  // Validator → Conditional routing based on validation result
  workflow.addConditionalEdges(
    'validator' as any,
    shouldRetry,
    {
      optimizer: 'optimizer' as any,
      codeGenerator: 'codeGenerator' as any,
      error: 'error_handler' as any,
    } as any
  );

  // Optimizer → END (workflow complete)
  workflow.addEdge('optimizer' as any, END);

  // Error handler → END
  workflow.addEdge('error_handler' as any, END);

  // Compile the workflow
  const compiledWorkflow = workflow.compile();

  console.log('[Workflow] Financial Agent workflow compiled successfully');

  return compiledWorkflow;
}

/**
 * Execute the workflow with initial state
 * 
 * @param workflow - Compiled workflow
 * @param userRequest - User's natural language request
 * @param messages - Previous conversation messages
 * @returns Final agent state
 */
export async function executeWorkflow(
  workflow: any,
  userRequest: string,
  messages: any[] = []
): Promise<AgentState> {
  const initialState: AgentState = {
    messages,
    userRequest,
    retryCount: 0,
    metadata: {
      workflowStartTime: new Date().toISOString(),
    },
  };

  console.log('[Workflow] Starting workflow execution for request:', userRequest);

  try {
    const result = await logger.measureAsync(
      'langgraph_workflow',
      async () => await workflow.invoke(initialState),
      { operation: 'workflow_execution' }
    );
    
    console.log('[Workflow] Workflow completed successfully', {
      hasOptimizedCode: !!result.optimizedCode,
      retryCount: result.retryCount,
      securityScore: result.validationResult?.securityScore,
    });

    return result;
  } catch (error: any) {
    console.error('[Workflow] Workflow execution failed:', error);
    
    return {
      ...initialState,
      error: `Workflow execution failed: ${error.message}`,
      metadata: {
        ...initialState.metadata,
        workflowError: error.message,
        workflowEndTime: new Date().toISOString(),
      },
    };
  }
}

/**
 * Stream workflow execution with progress updates
 * 
 * @param workflow - Compiled workflow
 * @param userRequest - User's natural language request
 * @param messages - Previous conversation messages
 * @param onProgress - Callback for progress updates
 * @returns Final agent state
 */
export async function streamWorkflow(
  workflow: any,
  userRequest: string,
  messages: any[] = [],
  onProgress?: (node: string, state: Partial<AgentState>) => void
): Promise<AgentState> {
  const initialState: AgentState = {
    messages,
    userRequest,
    retryCount: 0,
    metadata: {
      workflowStartTime: new Date().toISOString(),
    },
  };

  console.log('[Workflow] Starting streaming workflow execution');

  try {
    let finalState: AgentState = initialState;

    // Stream through the workflow
    for await (const step of await workflow.stream(initialState)) {
      const [nodeName, nodeState] = Object.entries(step)[0] as [string, Partial<AgentState>];
      
      console.log(`[Workflow] Completed node: ${nodeName}`);
      
      // Merge state
      finalState = { ...finalState, ...nodeState };
      
      // Call progress callback
      if (onProgress) {
        onProgress(nodeName, nodeState);
      }
    }

    console.log('[Workflow] Streaming workflow completed');

    return finalState;
  } catch (error: any) {
    console.error('[Workflow] Streaming workflow failed:', error);
    
    return {
      ...initialState,
      error: `Workflow execution failed: ${error.message}`,
      metadata: {
        ...initialState.metadata,
        workflowError: error.message,
        workflowEndTime: new Date().toISOString(),
      },
    };
  }
}
