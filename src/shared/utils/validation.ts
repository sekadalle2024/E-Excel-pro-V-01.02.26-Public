/**
 * Validation utilities using Zod schemas
 */

import { z } from 'zod';

/**
 * Zod schema for ChatMessage validation
 */
export const ChatMessageSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1).max(5000),
  timestamp: z.date(),
  conversationId: z.string().uuid(),
  metadata: z.object({
    codeBlock: z.object({
      language: z.string(),
      code: z.string(),
      isExecutable: z.boolean(),
      executionStatus: z.enum(['pending', 'executing', 'success', 'error']).optional(),
    }).optional(),
    executionResult: z.any().optional(),
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.string().optional(),
      stack: z.string().optional(),
    }).optional(),
    isStreaming: z.boolean().optional(),
  }).optional(),
});

/**
 * Zod schema for FinancialIntent validation
 */
export const FinancialIntentSchema = z.object({
  modelType: z.enum(['dcf', 'lbo', 'scenario', 'sensitivity', 'custom']),
  parameters: z.record(z.any()),
  targetWorksheet: z.string().optional(),
  targetRange: z.string().regex(/^[A-Z]+[0-9]+:[A-Z]+[0-9]+$/).optional(),
  description: z.string().optional(),
});

/**
 * Zod schema for ExecutionResult validation
 */
export const ExecutionResultSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional(),
  executionTime: z.number().optional(),
  affectedRanges: z.array(z.string()).optional(),
  summary: z.object({
    rangesCreated: z.array(z.string()),
    formulasAdded: z.number(),
    cellsModified: z.number(),
    chartsCreated: z.number().optional(),
    tablesCreated: z.number().optional(),
    metrics: z.record(z.number()).optional(),
  }).optional(),
});

/**
 * Validate chat message
 */
export function validateChatMessage(data: unknown): { valid: boolean; error?: string; data?: any } {
  try {
    const validated = ChatMessageSchema.parse(data);
    return { valid: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { valid: false, error: error.errors.map((e: z.ZodIssue) => e.message).join(', ') };
    }
    return { valid: false, error: 'Unknown validation error' };
  }
}

/**
 * Validate financial intent
 */
export function validateFinancialIntent(data: unknown): { valid: boolean; error?: string; data?: any } {
  try {
    const validated = FinancialIntentSchema.parse(data);
    return { valid: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { valid: false, error: error.errors.map((e: z.ZodIssue) => e.message).join(', ') };
    }
    return { valid: false, error: 'Unknown validation error' };
  }
}

/**
 * Validate execution result
 */
export function validateExecutionResult(data: unknown): { valid: boolean; error?: string; data?: any } {
  try {
    const validated = ExecutionResultSchema.parse(data);
    return { valid: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { valid: false, error: error.errors.map((e: z.ZodIssue) => e.message).join(', ') };
    }
    return { valid: false, error: 'Unknown validation error' };
  }
}

/**
 * Validate Excel range address format
 * Examples: A1:B10, C5:D20, AA1:ZZ100
 */
export function validateRangeAddress(address: string): boolean {
  const rangeRegex = /^[A-Z]+[0-9]+:[A-Z]+[0-9]+$/;
  return rangeRegex.test(address);
}

/**
 * Validate single cell address format
 * Examples: A1, B5, AA10
 */
export function validateCellAddress(address: string): boolean {
  const cellRegex = /^[A-Z]+[0-9]+$/;
  return cellRegex.test(address);
}

/**
 * Validate worksheet name
 * Excel worksheet names cannot contain: \ / ? * [ ]
 * and must be 1-31 characters
 */
export function validateWorksheetName(name: string): boolean {
  if (name.length < 1 || name.length > 31) {
    return false;
  }
  const invalidChars = /[\\\/\?\*\[\]]/;
  return !invalidChars.test(name);
}

/**
 * Validate number is within safe range for Excel
 * Excel can handle numbers from -1.7976931348623157E+308 to 1.7976931348623157E+308
 */
export function validateExcelNumber(value: number): boolean {
  return !isNaN(value) && isFinite(value) && 
         value >= -1.7976931348623157e+308 && 
         value <= 1.7976931348623157e+308;
}

/**
 * Validate range size doesn't exceed maximum
 */
export function validateRangeSize(address: string, maxCells: number = 10000): boolean {
  const match = address.match(/^([A-Z]+)([0-9]+):([A-Z]+)([0-9]+)$/);
  if (!match) return false;
  
  const [, startCol, startRow, endCol, endRow] = match;
  
  const colStart = columnToNumber(startCol);
  const colEnd = columnToNumber(endCol);
  const rowStart = parseInt(startRow);
  const rowEnd = parseInt(endRow);
  
  const cols = colEnd - colStart + 1;
  const rows = rowEnd - rowStart + 1;
  const totalCells = cols * rows;
  
  return totalCells <= maxCells;
}

/**
 * Convert column letter to number (A=1, B=2, ..., Z=26, AA=27, etc.)
 */
function columnToNumber(column: string): number {
  let result = 0;
  for (let i = 0; i < column.length; i++) {
    result = result * 26 + (column.charCodeAt(i) - 64);
  }
  return result;
}
