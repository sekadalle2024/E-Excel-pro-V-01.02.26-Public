/**
 * Conditional Edge Logic - Routing logic for LangGraph workflow
 * 
 * This module contains functions that determine the next node
 * in the workflow based on the current state.
 */

// Type declarations for Node.js globals
declare const console: any;

import { AgentState, WorkflowNode } from '../../shared/types/agent.js';

/**
 * Maximum number of retry attempts for code generation
 */
const MAX_RETRIES = 3;

/**
 * Determine if code generation should be retried after validation failure
 * 
 * Routes to:
 * - 'optimizer' if validation passes
 * - 'codeGenerator' if validation fails and retryCount < MAX_RETRIES
 * - 'error' if max retries exceeded
 * 
 * @param state - Current agent state
 * @returns Next node to route to
 */
export function shouldRetry(state: AgentState): WorkflowNode {
  const { validationResult, retryCount, error } = state;

  // If there's a critical error, route to error handler
  if (error) {
    console.log('[ConditionalEdge] Routing to error handler due to error:', error);
    return 'error';
  }

  // If no validation result, something went wrong
  if (!validationResult) {
    console.error('[ConditionalEdge] No validation result available');
    return 'error';
  }

  // If validation passed, proceed to optimizer
  if (validationResult.isValid) {
    console.log('[ConditionalEdge] Validation passed, routing to optimizer');
    return 'optimizer';
  }

  // Validation failed - check retry count
  if (retryCount < MAX_RETRIES) {
    console.log(`[ConditionalEdge] Validation failed, retry ${retryCount + 1}/${MAX_RETRIES}`);
    return 'codeGenerator';
  }

  // Max retries exceeded
  console.error('[ConditionalEdge] Max retries exceeded, routing to error handler');
  return 'error';
}

/**
 * Determine next step after analyzer node
 * 
 * @param state - Current agent state
 * @returns Next node to route to
 */
export function afterAnalyzer(state: AgentState): WorkflowNode {
  const { financialIntent, error } = state;

  if (error) {
    console.log('[ConditionalEdge] Analyzer error, routing to error handler');
    return 'error';
  }

  if (!financialIntent) {
    console.error('[ConditionalEdge] No financial intent extracted');
    return 'error';
  }

  console.log('[ConditionalEdge] Analyzer completed, routing to code generator');
  return 'codeGenerator';
}

/**
 * Determine next step after code generator node
 * 
 * @param state - Current agent state
 * @returns Next node to route to
 */
export function afterCodeGenerator(state: AgentState): WorkflowNode {
  const { generatedCode, error } = state;

  if (error) {
    console.log('[ConditionalEdge] Code generation error, routing to error handler');
    return 'error';
  }

  if (!generatedCode) {
    console.error('[ConditionalEdge] No code generated');
    return 'error';
  }

  console.log('[ConditionalEdge] Code generated, routing to validator');
  return 'validator';
}

/**
 * Determine next step after optimizer node
 * 
 * @param state - Current agent state
 * @returns Next node to route to
 */
export function afterOptimizer(state: AgentState): WorkflowNode {
  const { optimizedCode, error } = state;

  if (error) {
    console.log('[ConditionalEdge] Optimizer error, routing to error handler');
    return 'error';
  }

  if (!optimizedCode) {
    console.error('[ConditionalEdge] No optimized code available');
    return 'error';
  }

  console.log('[ConditionalEdge] Optimization completed, workflow complete');
  return 'end';
}

/**
 * Check if state has critical errors that should stop the workflow
 * 
 * @param state - Current agent state
 * @returns True if workflow should stop
 */
export function hasCriticalError(state: AgentState): boolean {
  const { validationResult, error } = state;

  if (error) {
    return true;
  }

  if (validationResult && !validationResult.isValid) {
    const hasCritical = validationResult.errors.some(
      e => e.severity === 'critical'
    );
    return hasCritical;
  }

  return false;
}

/**
 * Get human-readable reason for routing decision
 * 
 * @param state - Current agent state
 * @param nextNode - Next node being routed to
 * @returns Explanation of routing decision
 */
export function getRoutingReason(state: AgentState, nextNode: WorkflowNode): string {
  const { validationResult, retryCount, error } = state;

  if (error) {
    return `Error occurred: ${error}`;
  }

  if (nextNode === 'optimizer') {
    return 'Validation passed successfully';
  }

  if (nextNode === 'codeGenerator') {
    const errorMessages = validationResult?.errors.map(e => e.message).join('; ') || 'Unknown errors';
    return `Validation failed (attempt ${retryCount + 1}/${MAX_RETRIES}): ${errorMessages}`;
  }

  if (nextNode === 'error') {
    if (retryCount >= MAX_RETRIES) {
      return `Max retries (${MAX_RETRIES}) exceeded`;
    }
    return 'Critical error in workflow';
  }

  return 'Proceeding to next step';
}
