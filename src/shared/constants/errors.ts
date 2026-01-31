/**
 * Error codes and user-friendly error messages
 */

export enum ErrorCode {
  // Security errors
  FORBIDDEN_PATTERN = 'FORBIDDEN_PATTERN',
  INVALID_API = 'INVALID_API',
  SECURITY_VIOLATION = 'SECURITY_VIOLATION',
  
  // Validation errors
  INVALID_CODE_SYNTAX = 'INVALID_CODE_SYNTAX',
  INVALID_RANGE_ADDRESS = 'INVALID_RANGE_ADDRESS',
  INVALID_PARAMETERS = 'INVALID_PARAMETERS',
  
  // Execution errors
  OFFICE_JS_ERROR = 'OFFICE_JS_ERROR',
  EXECUTION_TIMEOUT = 'EXECUTION_TIMEOUT',
  EXECUTION_FAILED = 'EXECUTION_FAILED',
  
  // Rate limiting
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  API_KEY_EXHAUSTED = 'API_KEY_EXHAUSTED',
  
  // Network errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  WEBSOCKET_ERROR = 'WEBSOCKET_ERROR',
  
  // LLM errors
  LLM_GENERATION_FAILED = 'LLM_GENERATION_FAILED',
  LLM_TIMEOUT = 'LLM_TIMEOUT',
  
  // General errors
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
}

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  // Security errors
  [ErrorCode.FORBIDDEN_PATTERN]: 
    'The generated code contains forbidden patterns for security reasons. Please try rephrasing your request.',
  [ErrorCode.INVALID_API]: 
    'The code uses APIs that are not allowed. Only Office.js Excel APIs are permitted.',
  [ErrorCode.SECURITY_VIOLATION]: 
    'A security violation was detected. The operation has been blocked.',
  
  // Validation errors
  [ErrorCode.INVALID_CODE_SYNTAX]: 
    'The generated code has syntax errors. Please try again.',
  [ErrorCode.INVALID_RANGE_ADDRESS]: 
    'The Excel range address is invalid. Please use format like "A1:B10".',
  [ErrorCode.INVALID_PARAMETERS]: 
    'The provided parameters are invalid. Please check your input.',
  
  // Execution errors
  [ErrorCode.OFFICE_JS_ERROR]: 
    'An error occurred while executing the Excel operation. Please ensure your workbook is ready.',
  [ErrorCode.EXECUTION_TIMEOUT]: 
    'The operation took too long to complete. Please try a smaller operation.',
  [ErrorCode.EXECUTION_FAILED]: 
    'Failed to execute the operation. Please try again.',
  
  // Rate limiting
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 
    'Too many requests. Please wait a moment before trying again.',
  [ErrorCode.API_KEY_EXHAUSTED]: 
    'Service is experiencing high demand. Your request has been queued.',
  
  // Network errors
  [ErrorCode.NETWORK_ERROR]: 
    'Network connection error. Please check your internet connection.',
  [ErrorCode.WEBSOCKET_ERROR]: 
    'Real-time connection lost. Attempting to reconnect...',
  
  // LLM errors
  [ErrorCode.LLM_GENERATION_FAILED]: 
    'Failed to generate code. Please try rephrasing your request.',
  [ErrorCode.LLM_TIMEOUT]: 
    'The AI took too long to respond. Please try again.',
  
  // General errors
  [ErrorCode.UNKNOWN_ERROR]: 
    'An unexpected error occurred. Please try again.',
  [ErrorCode.INTERNAL_SERVER_ERROR]: 
    'Internal server error. Our team has been notified.',
};

/**
 * Map Office.js error codes to user-friendly messages
 */
export const OFFICE_ERROR_MESSAGES: Record<string, string> = {
  'InvalidArgument': 'Invalid argument provided to Excel API.',
  'InvalidReference': 'The Excel reference is invalid or does not exist.',
  'InvalidBinding': 'The binding is invalid.',
  'InvalidSelection': 'The current selection is invalid for this operation.',
  'Unauthenticated': 'Authentication required. Please sign in.',
  'AccessDenied': 'Access denied. You may not have permission for this operation.',
  'ItemNotFound': 'The requested item was not found in the workbook.',
  'ActivityLimitReached': 'Activity limit reached. Please wait before trying again.',
  'GeneralException': 'An Excel error occurred. Please try again.',
  'NotImplemented': 'This feature is not yet implemented.',
  'ServiceNotAvailable': 'Excel service is temporarily unavailable.',
  'Conflict': 'A conflict occurred. The workbook may have been modified.',
  'ItemAlreadyExists': 'An item with this name already exists.',
  'InvalidOperation': 'This operation is not valid in the current context.',
  'RequestAborted': 'The request was aborted.',
  'ResponsePayloadSizeLimitExceeded': 'The operation result is too large. Try a smaller range.',
};

/**
 * Get user-friendly error message from error code
 */
export function getErrorMessage(code: ErrorCode): string {
  return ERROR_MESSAGES[code] || ERROR_MESSAGES[ErrorCode.UNKNOWN_ERROR];
}

/**
 * Get user-friendly message from Office.js error
 */
export function getOfficeErrorMessage(officeErrorCode: string): string {
  return OFFICE_ERROR_MESSAGES[officeErrorCode] || OFFICE_ERROR_MESSAGES['GeneralException'];
}
