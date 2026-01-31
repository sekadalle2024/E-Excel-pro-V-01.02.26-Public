/**
 * Demo script showing ExcelExecutor usage
 * This would run in the Excel taskpane context where Office.js is available
 */

import { ExcelExecutor } from './src/taskpane/services/ExcelExecutor';

// Example usage in Excel Add-in context
async function demoExcelExecutor() {
  const executor = new ExcelExecutor();

  console.log('=== ExcelExecutor Demo ===\n');

  // Example 1: Simple range operation
  console.log('Example 1: Setting values in a range');
  const simpleCode = `
    await Excel.run(async (context) => {
      const sheet = context.workbook.worksheets.getActiveWorksheet();
      const range = sheet.getRange('A1:B2');
      range.values = [
        ['Revenue', 1000],
        ['Expenses', 500]
      ];
      await context.sync();
    });
  `;

  const result1 = await executor.execute(simpleCode);
  console.log('Success:', result1.success);
  console.log('Execution Time:', result1.executionTime, 'ms');
  console.log('');

  // Example 2: Creating a DCF model structure
  console.log('Example 2: Creating DCF model structure');
  const dcfCode = `
    await Excel.run(async (context) => {
      const sheet = context.workbook.worksheets.getActiveWorksheet();
      
      // Create headers
      const headers = sheet.getRange('A1:F1');
      headers.values = [['Year', 'Revenue', 'EBITDA', 'FCF', 'Discount Factor', 'PV']];
      headers.format.font.bold = true;
      
      // Create 5-year projection
      const data = sheet.getRange('A2:F6');
      data.values = [
        [1, 1000, 300, 250, '=1/(1+0.1)^A2', '=D2*E2'],
        [2, 1100, 330, 275, '=1/(1+0.1)^A3', '=D3*E3'],
        [3, 1210, 363, 303, '=1/(1+0.1)^A4', '=D4*E4'],
        [4, 1331, 399, 333, '=1/(1+0.1)^A5', '=D5*E5'],
        [5, 1464, 439, 366, '=1/(1+0.1)^A6', '=D6*E6']
      ];
      
      // Add NPV calculation
      const npvCell = sheet.getRange('F7');
      npvCell.values = [['=SUM(F2:F6)']];
      npvCell.format.font.bold = true;
      
      await context.sync();
    });
  `;

  const result2 = await executor.execute(dcfCode);
  console.log('Success:', result2.success);
  console.log('Execution Time:', result2.executionTime, 'ms');
  console.log('');

  // Example 3: Get execution statistics
  console.log('Example 3: Execution Statistics');
  const stats = executor.getExecutionStats();
  console.log('Total Executions:', stats.totalExecutions);
  console.log('Success Rate:', stats.successRate.toFixed(2), '%');
  console.log('Average Execution Time:', stats.averageExecutionTime.toFixed(2), 'ms');
  console.log('');

  // Example 4: Validation before execution
  console.log('Example 4: Pre-execution validation');
  const invalidCode = 'console.log("No Excel.run wrapper")';
  const validation = executor.validateBeforeExecution(invalidCode);
  console.log('Valid:', validation.valid);
  if (!validation.valid) {
    console.log('Error:', validation.error);
  }
  console.log('');

  // Example 5: Error handling
  console.log('Example 5: Error handling');
  const errorCode = `
    await Excel.run(async (context) => {
      const sheet = context.workbook.worksheets.getActiveWorksheet();
      const range = sheet.getRange('INVALID_RANGE');
      await context.sync();
    });
  `;

  const result5 = await executor.execute(errorCode);
  console.log('Success:', result5.success);
  if (!result5.success) {
    console.log('Error:', result5.error);
  }
  console.log('');

  console.log('=== Demo Complete ===');
}

// Note: This demo would only work in an Excel Add-in context
// where Office.js (Excel and Office globals) are available
console.log('ExcelExecutor Demo');
console.log('This demo requires Office.js context (Excel Add-in)');
console.log('Run this code in the taskpane of an Excel Add-in to see it in action.');
