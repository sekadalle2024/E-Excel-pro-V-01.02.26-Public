/**
 * Unit tests for SecurityValidator
 */

import { SecurityValidator } from '../../src/server/services/SecurityValidator';
import { ErrorCode } from '../../src/shared/constants/errors';

describe('SecurityValidator', () => {
  let validator: SecurityValidator;

  beforeEach(() => {
    validator = new SecurityValidator();
  });

  describe('Forbidden Patterns', () => {
    it('should reject code with eval pattern', () => {
      const code = `
        Excel.run(async (context) => {
          eval("malicious code");
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].code).toBe(ErrorCode.FORBIDDEN_PATTERN);
      expect(result.errors[0].message).toContain('eval');
    });

    it('should reject code with Function constructor', () => {
      const code = `
        Excel.run(async (context) => {
          const fn = new Function('return 1');
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('Function'))).toBe(true);
    });

    it('should reject code with require pattern', () => {
      const code = `
        Excel.run(async (context) => {
          const fs = require('fs');
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('require'))).toBe(true);
    });

    it('should reject code with import pattern', () => {
      const code = `
        import fs from 'fs';
        Excel.run(async (context) => {
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('import'))).toBe(true);
    });
  });

  describe('Excel.run() Wrapper', () => {
    it('should accept valid Office.js code with Excel.run wrapper', () => {
      const code = `
        Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1:B10');
          range.values = [[1, 2]];
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject code without Excel.run wrapper', () => {
      const code = `
        const sheet = context.workbook.worksheets.getActiveWorksheet();
        await context.sync();
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('Excel.run'))).toBe(true);
    });

    it('should accept alternative Excel.run syntax with function', () => {
      const code = `
        Excel.run(function(context) {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          return context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(true);
    });
  });

  describe('context.sync() Count', () => {
    it('should accept code with single context.sync()', () => {
      const code = `
        Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1');
          range.values = [[100]];
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should warn about multiple context.sync() calls', () => {
      const code = `
        Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
          const range = sheet.getRange('A1');
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.code === 'MULTIPLE_CONTEXT_SYNC')).toBe(true);
    });

    it('should reject code with too many context.sync() calls', () => {
      const code = `
        Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
          const range1 = sheet.getRange('A1');
          await context.sync();
          const range2 = sheet.getRange('B1');
          await context.sync();
          const range3 = sheet.getRange('C1');
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('Too many context.sync()'))).toBe(true);
    });

    it('should warn when no context.sync() is found', () => {
      const code = `
        Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1');
        });
      `;
      const result = validator.validate(code);
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.code === 'NO_CONTEXT_SYNC')).toBe(true);
    });
  });

  describe('Security Score', () => {
    it('should return perfect score for valid code', () => {
      const code = `
        Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          const range = sheet.getRange('A1:B10');
          range.values = [[1, 2]];
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.securityScore).toBe(100);
    });

    it('should reduce score for critical errors', () => {
      const code = `
        Excel.run(async (context) => {
          eval("malicious");
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.securityScore).toBeLessThan(100);
    });
  });

  describe('Suggestions', () => {
    it('should provide suggestions for forbidden patterns', () => {
      const code = `
        Excel.run(async (context) => {
          eval("test");
          await context.sync();
        });
      `;
      const result = validator.validate(code);
      
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions!.length).toBeGreaterThan(0);
      expect(result.suggestions!.some(s => s.includes('dynamic code execution'))).toBe(true);
    });

    it('should provide suggestions for missing Excel.run', () => {
      const code = `
        const sheet = context.workbook.worksheets.getActiveWorksheet();
      `;
      const result = validator.validate(code);
      
      expect(result.suggestions!.some(s => s.includes('Excel.run'))).toBe(true);
    });
  });

  describe('validateOrThrow', () => {
    it('should not throw for valid code', () => {
      const code = `
        Excel.run(async (context) => {
          const sheet = context.workbook.worksheets.getActiveWorksheet();
          await context.sync();
        });
      `;
      
      expect(() => validator.validateOrThrow(code)).not.toThrow();
    });

    it('should throw for invalid code', () => {
      const code = `
        eval("malicious code");
      `;
      
      expect(() => validator.validateOrThrow(code)).toThrow('Code validation failed');
    });
  });

  describe('Code Length Validation', () => {
    it('should reject code exceeding maximum length', () => {
      const longCode = 'Excel.run(async (context) => {\n' + 'a'.repeat(60000) + '\nawait context.sync();\n});';
      const result = validator.validate(longCode);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('exceeds maximum length'))).toBe(true);
    });
  });
});
