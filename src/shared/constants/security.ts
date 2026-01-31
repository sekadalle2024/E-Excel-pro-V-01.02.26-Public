/**
 * Security constants for code validation
 */

/**
 * Whitelist of allowed Office.js APIs and global objects
 */
export const ALLOWED_APIS = [
  // Excel namespace
  'Excel',
  'Excel.run',
  'Excel.RequestContext',
  'Excel.Range',
  'Excel.Worksheet',
  'Excel.Workbook',
  'Excel.WorksheetCollection',
  'Excel.RangeFormat',
  'Excel.RangeBorder',
  'Excel.RangeBorderCollection',
  'Excel.ChartCollection',
  'Excel.Chart',
  'Excel.TableCollection',
  'Excel.Table',
  'Excel.NamedItemCollection',
  'Excel.NamedItem',
  
  // OfficeExtension
  'OfficeExtension',
  'OfficeExtension.Error',
  'OfficeExtension.ErrorCodes',
  
  // Standard JavaScript
  'console',
  'console.log',
  'console.error',
  'console.warn',
  'JSON',
  'JSON.parse',
  'JSON.stringify',
  'Math',
  'Date',
  'Array',
  'Object',
  'String',
  'Number',
  'Boolean',
  
  // Async operations
  'Promise',
  'async',
  'await',
];

/**
 * Forbidden code patterns that pose security risks
 */
export const FORBIDDEN_PATTERNS = [
  // Dynamic code execution
  /\beval\s*\(/gi,
  /new\s+Function\s*\(/gi,
  /Function\s*\(/gi,
  /setTimeout\s*\(\s*["'`]/gi,  // setTimeout with string
  /setInterval\s*\(\s*["'`]/gi, // setInterval with string
  
  // Module system access
  /\brequire\s*\(/gi,
  /\bimport\s*\(/gi,
  /import\s+.*\s+from/gi,
  /export\s+/gi,
  
  // File system access
  /\bfs\./gi,
  /\bpath\./gi,
  /\bprocess\./gi,
  
  // Network access
  /\bfetch\s*\(/gi,
  /\bXMLHttpRequest/gi,
  /\bWebSocket/gi,
  /\bhttp\./gi,
  /\bhttps\./gi,
  
  // Global scope manipulation
  /\bglobal\./gi,
  /\bwindow\./gi,
  /\bdocument\./gi,
  /\blocalStorage/gi,
  /\bsessionStorage/gi,
  
  // Dangerous constructors
  /\bWorker\s*\(/gi,
  /\bSharedWorker\s*\(/gi,
  /\bServiceWorker/gi,
  
  // Script injection
  /<script/gi,
  /javascript:/gi,
  /on\w+\s*=/gi, // Event handlers like onclick=
];

/**
 * Maximum allowed values for safety
 */
export const SECURITY_LIMITS = {
  MAX_RANGE_CELLS: 10000,           // Maximum cells in a single operation
  MAX_CODE_LENGTH: 50000,            // Maximum characters in generated code
  MAX_EXECUTION_TIME_MS: 30000,      // 30 seconds max execution
  MAX_CONTEXT_SYNC_CALLS: 3,         // Maximum context.sync() calls per operation
  MAX_RETRY_ATTEMPTS: 3,             // Maximum retry attempts for code generation
  MAX_CONVERSATION_MESSAGES: 100,    // Maximum messages in conversation history
};

/**
 * Allowed Excel formula functions
 */
export const ALLOWED_EXCEL_FORMULAS = [
  // Financial functions
  'NPV', 'XNPV', 'IRR', 'XIRR', 'PV', 'FV', 'PMT', 'RATE',
  
  // Math functions
  'SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNTA',
  'ROUND', 'ROUNDUP', 'ROUNDDOWN', 'ABS', 'SQRT', 'POWER',
  
  // Logical functions
  'IF', 'AND', 'OR', 'NOT', 'IFERROR', 'IFNA',
  
  // Lookup functions
  'VLOOKUP', 'HLOOKUP', 'INDEX', 'MATCH', 'XLOOKUP',
  
  // Text functions
  'CONCATENATE', 'CONCAT', 'TEXT', 'LEFT', 'RIGHT', 'MID',
  
  // Date functions
  'TODAY', 'NOW', 'DATE', 'YEAR', 'MONTH', 'DAY',
  
  // Statistical functions
  'STDEV', 'STDEVP', 'VAR', 'VARP', 'MEDIAN', 'MODE',
];

/**
 * Content Security Policy directives
 */
export const CSP_DIRECTIVES = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", "'unsafe-inline'", "https://appsforoffice.microsoft.com"],
  styleSrc: ["'self'", "'unsafe-inline'", "https://static2.sharepointonline.com"],
  connectSrc: [
    "'self'",
    "wss://localhost:3000",
    "wss://localhost:3001",
    "https://generativelanguage.googleapis.com",
    "https://api.openai.com",
  ],
  imgSrc: ["'self'", "data:", "https:"],
  fontSrc: ["'self'", "https://static2.sharepointonline.com"],
  frameSrc: ["'none'"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
};
