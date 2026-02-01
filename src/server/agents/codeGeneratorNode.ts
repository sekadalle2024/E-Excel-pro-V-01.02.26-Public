/**
 * Code Generator Node - Generates Office.js code using LLM
 * 
 * This node takes the financial intent and generates executable
 * Office.js code that will create the requested financial model.
 */

// Type declarations for Node.js globals
declare const console: any;

import { AgentState } from '../../shared/types/agent.js';
import { LLMService } from '../services/LLMService.js';

/**
 * Code Generator node function
 * Generates Office.js code based on financial intent
 * 
 * @param state - Current agent state
 * @param llmService - LLM service instance for code generation
 * @returns Updated agent state with generatedCode
 */
export async function codeGeneratorNode(
  state: AgentState,
  llmService: LLMService
): Promise<Partial<AgentState>> {
  try {
    console.log('[CodeGeneratorNode] Starting code generation');
    
    const { userRequest, messages, financialIntent, validationResult } = state;

    // Build context from previous messages
    const context = messages.slice(-5); // Last 5 messages for context

    // If this is a retry, include validation feedback
    let enhancedRequest = userRequest;
    if (validationResult && !validationResult.isValid) {
      const errorMessages = validationResult.errors.map(e => e.message).join('; ');
      enhancedRequest = `${userRequest}\n\nPrevious attempt had validation errors: ${errorMessages}\nPlease fix these issues.`;
      
      console.log('[CodeGeneratorNode] Retry attempt with validation feedback');
    }

    // Generate code using LLM
    const generatedCode = await llmService.generateCode({
      userRequest: enhancedRequest,
      context,
      financialIntent,
      temperature: 0.7,
    });

    console.log('[CodeGeneratorNode] Code generated successfully', {
      codeLength: generatedCode.length,
      isRetry: state.retryCount > 0,
    });

    return {
      generatedCode,
      metadata: {
        ...state.metadata,
        codeGeneratorCompleted: true,
        generationTimestamp: new Date().toISOString(),
        codeLength: generatedCode.length,
      },
    };
  } catch (error: any) {
    console.error('[CodeGeneratorNode] Error generating code:', error);
    
    return {
      error: `Failed to generate code: ${error.message}`,
      metadata: {
        ...state.metadata,
        codeGeneratorError: error.message,
      },
    };
  }
}
