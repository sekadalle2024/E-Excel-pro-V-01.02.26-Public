/**
 * SecurityValidator - Validates generated Office.js code for security and best practices
 * 
 * This service ensures that AI-generated code:
 * 1. Does not contain forbidden patterns (eval, Function constructor, etc.)
 * 2. Only uses whitelisted Office.js APIs
 * 3. Has proper Excel.run() wrapper
 * 4. Does not exceed context.sync() call limits
 * 5. Follows Office.js best practices
 */

import { ValidationResult, ValidationError, ValidationWarning } from '../../shared/types/agent.js';
import { FORBIDDEN_PATTERNS, SECURITY_LIMITS, ALLOWED_APIS } from '../../shared/constants/security.js';
import { ErrorCode } from '../../shared/constants/errors.js';

export class SecurityValidator {
  /**
   * Validate generated Office.js code
   * @param code - The generated code to validate
   * @returns ValidationResult with isValid flag and any errors/warnings
   */
  public validate(code: string): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Check code length
    if (code.length > SECURITY_LIMITS.MAX_CODE_LENGTH) {
      errors.push({
        code: ErrorCode.SECURITY_VIOLATION,
        message: `Code exceeds maximum length of ${SECURITY_LIMITS.MAX_CODE_LENGTH} characters`,
        severity: 'error',
      });
    }

    // Check for forbidden patterns
    const forbiddenPatternErrors = this.checkForbiddenPatterns(code);
    errors.push(...forbiddenPatternErrors);

    // Check for Excel.run() wrapper
    const excelRunError = this.checkExcelRunWrapper(code);
    if (excelRunError) {
      errors.push(excelRunError);
    }

    // Check context.sync() count
    const syncCountResult = this.checkContextSyncCount(code);
    if (syncCountResult.error) {
      errors.push(syncCountResult.error);
    }
    if (syncCountResult.warning) {
      warnings.push(syncCountResult.warning);
    }

    // Check API whitelist (warnings only for now)
    const apiWarnings = this.checkAPIWhitelist(code);
    warnings.push(...apiWarnings);

    // Calculate security score (0-100)
    const securityScore = this.calculateSecurityScore(errors, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions: this.generateSuggestions(errors, warnings),
      securityScore,
    };
  }

  /**
   * Check for forbidden code patterns
   */
  private checkForbiddenPatterns(code: string): ValidationError[] {
    const errors: ValidationError[] = [];

    for (const pattern of FORBIDDEN_PATTERNS) {
      const matches = code.match(pattern);
      if (matches) {
        const match = matches[0];
        const line = this.getLineNumber(code, code.indexOf(match));
        
        errors.push({
          code: ErrorCode.FORBIDDEN_PATTERN,
          message: `Forbidden pattern detected: "${match}". This pattern is not allowed for security reasons.`,
          line,
          severity: 'critical',
        });
      }
    }

    return errors;
  }

  /**
   * Check if code has proper Excel.run() wrapper
   */
  private checkExcelRunWrapper(code: string): ValidationError | null {
    // Check for Excel.run pattern
    const excelRunPattern = /Excel\.run\s*\(\s*async\s*\(\s*context\s*\)\s*=>/;
    const hasExcelRun = excelRunPattern.test(code);

    if (!hasExcelRun) {
      // Also check for alternative patterns
      const alternativePattern = /Excel\.run\s*\(\s*function\s*\(\s*context\s*\)/;
      const hasAlternative = alternativePattern.test(code);

      if (!hasAlternative) {
        return {
          code: ErrorCode.INVALID_CODE_SYNTAX,
          message: 'Code must be wrapped in Excel.run() with async context parameter. Example: Excel.run(async (context) => { ... })',
          severity: 'error',
        };
      }
    }

    return null;
  }

  /**
   * Check context.sync() call count
   */
  private checkContextSyncCount(code: string): {
    error?: ValidationError;
    warning?: ValidationWarning;
  } {
    // Count context.sync() calls
    const syncPattern = /context\.sync\s*\(\s*\)/g;
    const matches = code.match(syncPattern);
    const syncCount = matches ? matches.length : 0;

    if (syncCount > SECURITY_LIMITS.MAX_CONTEXT_SYNC_CALLS) {
      return {
        error: {
          code: ErrorCode.SECURITY_VIOLATION,
          message: `Too many context.sync() calls (${syncCount}). Maximum allowed is ${SECURITY_LIMITS.MAX_CONTEXT_SYNC_CALLS}. Batch operations to reduce sync calls.`,
          severity: 'error',
        },
      };
    }

    if (syncCount === 0) {
      return {
        warning: {
          code: 'NO_CONTEXT_SYNC',
          message: 'No context.sync() calls found. Office.js operations require at least one context.sync() to execute.',
          suggestion: 'Add await context.sync() after queuing Office.js operations.',
        },
      };
    }

    if (syncCount > 1) {
      return {
        warning: {
          code: 'MULTIPLE_CONTEXT_SYNC',
          message: `Found ${syncCount} context.sync() calls. Consider batching operations to use fewer sync calls for better performance.`,
          suggestion: 'Batch related operations together and sync once at the end.',
        },
      };
    }

    return {};
  }

  /**
   * Check if code uses only whitelisted APIs
   */
  private checkAPIWhitelist(code: string): ValidationWarning[] {
    const warnings: ValidationWarning[] = [];

    // Extract potential API calls (simplified approach)
    // Look for patterns like: identifier.method() or new Identifier()
    const apiCallPattern = /\b([A-Z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)*)\s*(?:\(|\.)/g;
    const matches = code.matchAll(apiCallPattern);

    const usedAPIs = new Set<string>();
    for (const match of matches) {
      const api = match[1];
      usedAPIs.add(api);
    }

    // Check each used API against whitelist
    for (const api of usedAPIs) {
      // Check if API or its parent namespace is in whitelist
      const isAllowed = ALLOWED_APIS.some(allowedApi => 
        api === allowedApi || 
        api.startsWith(allowedApi + '.') ||
        allowedApi.startsWith(api + '.')
      );

      if (!isAllowed) {
        // Skip common JavaScript patterns that are safe
        const safePatterns = ['Promise', 'Array', 'Object', 'String', 'Number', 'Boolean', 'Date', 'Math', 'JSON'];
        if (!safePatterns.includes(api.split('.')[0])) {
          warnings.push({
            code: 'UNRECOGNIZED_API',
            message: `Unrecognized API: "${api}". Ensure this is a valid Office.js API.`,
            suggestion: `Verify that "${api}" is part of the Office.js Excel API.`,
          });
        }
      }
    }

    return warnings;
  }

  /**
   * Calculate security score based on errors and warnings
   */
  private calculateSecurityScore(errors: ValidationError[], warnings: ValidationWarning[]): number {
    let score = 100;

    // Deduct points for errors
    for (const error of errors) {
      if (error.severity === 'critical') {
        score -= 30;
      } else {
        score -= 15;
      }
    }

    // Deduct points for warnings
    score -= warnings.length * 5;

    return Math.max(0, score);
  }

  /**
   * Generate helpful suggestions based on validation results
   */
  private generateSuggestions(errors: ValidationError[], warnings: ValidationWarning[]): string[] {
    const suggestions: string[] = [];

    // Check for common issues and provide suggestions
    const hasForbiddenPattern = errors.some(e => e.code === ErrorCode.FORBIDDEN_PATTERN);
    if (hasForbiddenPattern) {
      suggestions.push('Remove any dynamic code execution patterns (eval, Function constructor)');
      suggestions.push('Use only Office.js APIs for Excel manipulation');
    }

    const hasNoExcelRun = errors.some(e => e.message.includes('Excel.run'));
    if (hasNoExcelRun) {
      suggestions.push('Wrap all Office.js code in Excel.run(async (context) => { ... })');
    }

    const hasTooManySyncs = errors.some(e => e.message.includes('context.sync'));
    if (hasTooManySyncs) {
      suggestions.push('Batch multiple operations together before calling context.sync()');
      suggestions.push('Aim for a single context.sync() call per logical operation group');
    }

    const hasAPIWarnings = warnings.some(w => w.code === 'UNRECOGNIZED_API');
    if (hasAPIWarnings) {
      suggestions.push('Verify all APIs are part of the Office.js Excel namespace');
    }

    return suggestions;
  }

  /**
   * Get line number for a character position in code
   */
  private getLineNumber(code: string, position: number): number {
    const lines = code.substring(0, position).split('\n');
    return lines.length;
  }

  /**
   * Validate code and throw if invalid (convenience method)
   */
  public validateOrThrow(code: string): void {
    const result = this.validate(code);
    if (!result.isValid) {
      const errorMessages = result.errors.map(e => e.message).join('; ');
      throw new Error(`Code validation failed: ${errorMessages}`);
    }
  }
}
