/**
 * Validator Node - Validates generated code for security and correctness
 * 
 * This node runs the SecurityValidator on generated code to ensure
 * it meets all security requirements and Office.js best practices.
 */

// Type declarations for Node.js globals
declare const console: any;

import { AgentState } from '../../shared/types/agent.js';
import { SecurityValidator } from '../services/SecurityValidator.js';

/**
 * Validator node function
 * Validates generated code for security and correctness
 * 
 * @param state - Current agent state
 * @param securityValidator - Security validator instance
 * @returns Updated agent state with validationResult
 */
export async function validatorNode(
  state: AgentState,
  securityValidator: SecurityValidator
): Promise<Partial<AgentState>> {
  try {
    console.log('[ValidatorNode] Starting code validation');
    
    const { generatedCode } = state;

    if (!generatedCode) {
      console.error('[ValidatorNode] No code to validate');
      return {
        error: 'No code available for validation',
        metadata: {
          ...state.metadata,
          validatorError: 'Missing generated code',
        },
      };
    }

    // Validate the generated code
    const validationResult = securityValidator.validate(generatedCode);

    console.log('[ValidatorNode] Validation completed', {
      isValid: validationResult.isValid,
      errorCount: validationResult.errors.length,
      warningCount: validationResult.warnings.length,
      securityScore: validationResult.securityScore,
    });

    // Log validation details
    if (!validationResult.isValid) {
      console.warn('[ValidatorNode] Validation failed with errors:', 
        validationResult.errors.map(e => e.message)
      );
    }

    if (validationResult.warnings.length > 0) {
      console.warn('[ValidatorNode] Validation warnings:', 
        validationResult.warnings.map(w => w.message)
      );
    }

    return {
      validationResult,
      metadata: {
        ...state.metadata,
        validatorCompleted: true,
        validationTimestamp: new Date().toISOString(),
        securityScore: validationResult.securityScore,
      },
    };
  } catch (error: any) {
    console.error('[ValidatorNode] Error during validation:', error);
    
    return {
      error: `Validation failed: ${error.message}`,
      validationResult: {
        isValid: false,
        errors: [{
          code: 'VALIDATION_ERROR',
          message: error.message,
          severity: 'critical' as const,
        }],
        warnings: [],
      },
      metadata: {
        ...state.metadata,
        validatorError: error.message,
      },
    };
  }
}
