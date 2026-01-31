/**
 * LangGraph agent and workflow types
 */

import { ChatMessage } from './chat';
import { FinancialIntent } from './financial';
import { ExecutionResult } from './excel';

export interface AgentState {
  messages: ChatMessage[];
  userRequest: string;
  financialIntent?: FinancialIntent;
  generatedCode?: string;
  validationResult?: ValidationResult;
  optimizedCode?: string;
  executionResult?: ExecutionResult;
  retryCount: number;
  error?: string;
  metadata?: Record<string, any>;
}

export interface WorkflowState extends AgentState {
  currentNode: WorkflowNode;
  previousNode?: WorkflowNode;
  isComplete: boolean;
  startTime: Date;
  endTime?: Date;
}

export type WorkflowNode = 
  | 'start'
  | 'analyzer'
  | 'codeGenerator'
  | 'validator'
  | 'optimizer'
  | 'executor'
  | 'end'
  | 'error';

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  suggestions?: string[];
  securityScore?: number;
  performanceScore?: number;
}

export interface ValidationError {
  code: string;
  message: string;
  line?: number;
  column?: number;
  severity: 'error' | 'critical';
}

export interface ValidationWarning {
  code: string;
  message: string;
  line?: number;
  column?: number;
  suggestion?: string;
}

export interface CodeAnalysis {
  syntaxValid: boolean;
  securityIssues: SecurityIssue[];
  performanceIssues: PerformanceIssue[];
  apiUsage: APIUsageInfo[];
  complexity: number;
}

export interface SecurityIssue {
  type: 'forbidden_pattern' | 'invalid_api' | 'suspicious_code';
  pattern: string;
  location: CodeLocation;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

export interface PerformanceIssue {
  type: 'multiple_sync' | 'inefficient_loop' | 'large_range' | 'redundant_load';
  location: CodeLocation;
  impact: 'low' | 'medium' | 'high';
  suggestion: string;
}

export interface APIUsageInfo {
  api: string;
  count: number;
  isAllowed: boolean;
}

export interface CodeLocation {
  line: number;
  column: number;
  length?: number;
}

export interface OptimizationResult {
  originalCode: string;
  optimizedCode: string;
  improvements: Improvement[];
  performanceGain?: number;
}

export interface Improvement {
  type: 'sync_reduction' | 'batch_operation' | 'load_optimization' | 'other';
  description: string;
  impact: 'low' | 'medium' | 'high';
}

export interface AgentConfig {
  maxRetries: number;
  timeout: number;
  enableCaching: boolean;
  enableOptimization: boolean;
  llmModel: string;
  temperature: number;
}

export interface NodeResult {
  success: boolean;
  data?: any;
  error?: string;
  nextNode?: WorkflowNode;
  shouldRetry?: boolean;
}
