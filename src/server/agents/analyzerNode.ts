/**
 * Analyzer Node - Extracts FinancialIntent from user messages
 * 
 * This node is the first step in the LangGraph workflow.
 * It analyzes the user's natural language request and extracts
 * structured financial intent including model type and parameters.
 */

// Type declarations for Node.js globals
declare const console: any;

import { AgentState } from '../../shared/types/agent.js';
import { LLMService } from '../services/LLMService.js';

/**
 * Analyzer node function
 * Extracts financial intent from user request
 * 
 * @param state - Current agent state
 * @param llmService - LLM service instance for intent extraction
 * @returns Updated agent state with financialIntent
 */
export async function analyzerNode(
  state: AgentState,
  llmService: LLMService
): Promise<Partial<AgentState>> {
  try {
    console.log('[AnalyzerNode] Starting analysis of user request');
    
    const { userRequest } = state;

    // Extract financial intent using LLM
    const financialIntent = await llmService.analyzeRequest(userRequest);

    console.log('[AnalyzerNode] Financial intent extracted:', {
      modelType: financialIntent.modelType,
      parametersCount: Object.keys(financialIntent.parameters).length,
    });

    return {
      financialIntent,
      metadata: {
        ...state.metadata,
        analyzerCompleted: true,
        analysisTimestamp: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    console.error('[AnalyzerNode] Error analyzing request:', error);
    
    return {
      error: `Failed to analyze request: ${error.message}`,
      metadata: {
        ...state.metadata,
        analyzerError: error.message,
      },
    };
  }
}
