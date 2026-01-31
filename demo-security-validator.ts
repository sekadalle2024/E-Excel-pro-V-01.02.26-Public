/**
 * Demo script to test SecurityValidator functionality
 * Run with: npx ts-node demo-security-validator.ts
 */

import { SecurityValidator } from './src/server/services/SecurityValidator';

const validator = new SecurityValidator();

console.log('=== SecurityValidator Demo ===\n');

// Test 1: Valid code
console.log('Test 1: Valid Office.js code');
const validCode = `
Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  const range = sheet.getRange('A1:B10');
  range.values = [[1, 2]];
  await context.sync();
});
`;
const result1 = validator.validate(validCode);
console.log('Valid:', result1.isValid);
console.log('Security Score:', result1.securityScore);
console.log('Errors:', result1.errors.length);
console.log('Warnings:', result1.warnings.length);
console.log('');

// Test 2: Code with eval (forbidden)
console.log('Test 2: Code with eval pattern (should fail)');
const evilCode = `
Excel.run(async (context) => {
  eval("malicious code");
  await context.sync();
});
`;
const result2 = validator.validate(evilCode);
console.log('Valid:', result2.isValid);
console.log('Security Score:', result2.securityScore);
console.log('Errors:', result2.errors.map(e => e.message));
console.log('');

// Test 3: Code without Excel.run wrapper
console.log('Test 3: Code without Excel.run wrapper (should fail)');
const noWrapperCode = `
const sheet = context.workbook.worksheets.getActiveWorksheet();
await context.sync();
`;
const result3 = validator.validate(noWrapperCode);
console.log('Valid:', result3.isValid);
console.log('Errors:', result3.errors.map(e => e.message));
console.log('');

// Test 4: Too many context.sync() calls
console.log('Test 4: Too many context.sync() calls (should fail)');
const tooManySyncs = `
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
const result4 = validator.validate(tooManySyncs);
console.log('Valid:', result4.isValid);
console.log('Errors:', result4.errors.map(e => e.message));
console.log('');

// Test 5: Code with require (forbidden)
console.log('Test 5: Code with require pattern (should fail)');
const requireCode = `
Excel.run(async (context) => {
  const fs = require('fs');
  await context.sync();
});
`;
const result5 = validator.validate(requireCode);
console.log('Valid:', result5.isValid);
console.log('Errors:', result5.errors.map(e => e.message));
console.log('Suggestions:', result5.suggestions);
console.log('');

console.log('=== Demo Complete ===');
