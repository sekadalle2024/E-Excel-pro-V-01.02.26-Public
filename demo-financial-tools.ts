/**
 * Demo: Financial Modeling Tools
 * 
 * This file demonstrates how to use the financial modeling tools
 * to create DCF models and scenario analysis tables in Excel.
 * 
 * Note: This demo file requires Office.js runtime to execute.
 * The Excel global is provided by Office.js at runtime.
 */

// @ts-ignore - Excel global is provided by Office.js runtime
declare const Excel: any;

import {
  createDCFModel,
  createScenarioTable,
  formatFinancialRange,
  applyFinancialFormat
} from './src/shared/utils/excelTools';

import {
  calculateNPV,
  calculateIRR,
  calculateWACC,
  generateWACCFormula,
  generateFreeCashFlowFormula,
  calculateDCFMetrics
} from './src/shared/utils/financialCalculations';

import type { ScenarioDefinition, DCFModel } from './src/shared/types/financial';

/**
 * Example 1: Create a DCF Model
 * 
 * This example shows how to create a complete DCF valuation model
 * with projections, terminal value, and NPV calculation.
 */
async function exampleCreateDCFModel() {
  await Excel.run(async (context) => {
    const sheet = context.workbook.worksheets.getActiveWorksheet();
    
    // Create a 5-year DCF model starting at cell A1
    const result = await createDCFModel(context, sheet, 'A1', {
      projectionYears: 5,
      discountRate: 0.10,  // 10% WACC
      terminalGrowthRate: 0.03,  // 3% perpetual growth
      initialRevenue: 10000000,  // $10M initial revenue
      revenueGrowthRates: [0.15, 0.12, 0.10, 0.08, 0.06],  // Declining growth
      ebitdaMargin: 0.25,  // 25% EBITDA margin
      taxRate: 0.25,  // 25% tax rate
      capexPercent: 0.05,  // 5% of revenue
      nwcPercent: 0.02,  // 2% of revenue
      daPercent: 0.03  // 3% of revenue
    });
    
    await context.sync();
    
    console.log('DCF Model Created:');
    console.log(`- Range: ${result.range}`);
    console.log(`- Summary Range: ${result.summaryRange}`);
    console.log(`- Formulas Added: ${result.formulaCount}`);
  });
}

/**
 * Example 2: Create a Scenario Analysis Table
 * 
 * This example shows how to create a scenario analysis table
 * with dropdown selection and dynamic value lookup.
 */
async function exampleCreateScenarioTable() {
  await Excel.run(async (context) => {
    const sheet = context.workbook.worksheets.getActiveWorksheet();
    
    // Define scenarios
    const scenarios: ScenarioDefinition[] = [
      {
        name: 'Base Case',
        variables: {
          'Revenue Growth': 0.10,
          'EBITDA Margin': 0.25,
          'Discount Rate': 0.10,
          'Terminal Growth': 0.03
        },
        description: 'Expected scenario with moderate growth'
      },
      {
        name: 'Bull Case',
        variables: {
          'Revenue Growth': 0.20,
          'EBITDA Margin': 0.30,
          'Discount Rate': 0.09,
          'Terminal Growth': 0.04
        },
        description: 'Optimistic scenario with strong growth'
      },
      {
        name: 'Bear Case',
        variables: {
          'Revenue Growth': 0.05,
          'EBITDA Margin': 0.20,
          'Discount Rate': 0.12,
          'Terminal Growth': 0.02
        },
        description: 'Conservative scenario with slower growth'
      }
    ];
    
    // Create scenario table starting at cell A1
    const result = await createScenarioTable(context, sheet, 'A1', scenarios);
    
    await context.sync();
    
    console.log('Scenario Table Created:');
    console.log(`- Range: ${result.range}`);
    console.log(`- Dropdown Cell: ${result.dropdownCell}`);
    console.log(`- Formulas Added: ${result.formulaCount}`);
  });
}

/**
 * Example 3: Calculate Financial Metrics
 * 
 * This example shows how to use the financial calculation utilities
 * to generate Excel formulas and calculate metrics.
 */
async function exampleFinancialCalculations() {
  // Generate NPV formula
  const npvFormula = calculateNPV(0.10, 'B2:B6', 'A2:A6');
  console.log('NPV Formula:', npvFormula);
  // Output: =XNPV(0.1,B2:B6,A2:A6)
  
  // Generate IRR formula
  const irrFormula = calculateIRR('B2:B6', 'A2:A6');
  console.log('IRR Formula:', irrFormula);
  // Output: =XIRR(B2:B6,A2:A6,0.1)
  
  // Calculate WACC
  const wacc = calculateWACC(
    1000000,  // $1M equity
    500000,   // $500K debt
    0.12,     // 12% cost of equity
    0.06,     // 6% cost of debt
    0.25      // 25% tax rate
  );
  console.log('WACC:', (wacc * 100).toFixed(2) + '%');
  // Output: WACC: 9.00%
  
  // Generate WACC formula for Excel
  const waccFormula = generateWACCFormula('B1', 'B2', 'B3', 'B4', 'B5');
  console.log('WACC Formula:', waccFormula);
  // Output: =(B1/(B1+B2))*B3+(B2/(B1+B2))*B4*(1-B5)
  
  // Generate Free Cash Flow formula
  const fcfFormula = generateFreeCashFlowFormula('B1', 'B2', 'B3', 'B4', 'B5');
  console.log('FCF Formula:', fcfFormula);
  // Output: =B1*(1-B2)+B5-B3-B4
}

/**
 * Example 4: Calculate DCF Metrics from Data
 * 
 * This example shows how to calculate NPV and IRR from cash flow data.
 */
function exampleCalculateDCFMetrics() {
  const dcfModel: DCFModel = {
    projectionYears: 5,
    discountRate: 0.10,
    terminalGrowthRate: 0.03,
    cashFlows: [-1000000, 200000, 250000, 300000, 350000, 400000]
  };
  
  const metrics = calculateDCFMetrics(dcfModel);
  
  console.log('DCF Metrics:');
  console.log(`- NPV: $${metrics.npv?.toFixed(2)}`);
  console.log(`- IRR: ${((metrics.irr || 0) * 100).toFixed(2)}%`);
}

/**
 * Example 5: Format Financial Ranges
 * 
 * This example shows how to apply financial formatting to ranges.
 */
async function exampleFormatFinancialRange() {
  await Excel.run(async (context) => {
    const sheet = context.workbook.worksheets.getActiveWorksheet();
    
    // Format a range with borders and currency format
    await formatFinancialRange(context, sheet, 'A1:E10', {
      numberFormat: '$#,##0.00',
      bold: true,
      borders: true,
      backgroundColor: '#F2F2F2',
      horizontalAlignment: 'Right',
      autoFit: true
    });
    
    // Apply standard financial formats
    await applyFinancialFormat(context, sheet, 'A1:A10', 'currency');
    await applyFinancialFormat(context, sheet, 'B1:B10', 'percentage');
    await applyFinancialFormat(context, sheet, 'C1:C10', 'accounting');
    
    await context.sync();
    
    console.log('Financial formatting applied successfully');
  });
}

/**
 * Example 6: Complete Financial Model Workflow
 * 
 * This example shows a complete workflow combining DCF model creation
 * with scenario analysis.
 */
async function exampleCompleteWorkflow() {
  await Excel.run(async (context) => {
    const sheet = context.workbook.worksheets.getActiveWorksheet();
    
    // Step 1: Create DCF model
    console.log('Creating DCF model...');
    const dcfResult = await createDCFModel(context, sheet, 'A1', {
      projectionYears: 5,
      discountRate: 0.10,
      terminalGrowthRate: 0.03,
      initialRevenue: 10000000,
      revenueGrowthRates: [0.15, 0.12, 0.10, 0.08, 0.06],
      ebitdaMargin: 0.25,
      taxRate: 0.25,
      capexPercent: 0.05,
      nwcPercent: 0.02,
      daPercent: 0.03
    });
    
    // Step 2: Create scenario analysis below the DCF model
    console.log('Creating scenario analysis...');
    const scenarios: ScenarioDefinition[] = [
      {
        name: 'Base Case',
        variables: {
          'Discount Rate': 0.10,
          'Terminal Growth': 0.03,
          'EBITDA Margin': 0.25
        }
      },
      {
        name: 'Optimistic',
        variables: {
          'Discount Rate': 0.09,
          'Terminal Growth': 0.04,
          'EBITDA Margin': 0.30
        }
      },
      {
        name: 'Pessimistic',
        variables: {
          'Discount Rate': 0.12,
          'Terminal Growth': 0.02,
          'EBITDA Margin': 0.20
        }
      }
    ];
    
    const scenarioResult = await createScenarioTable(context, sheet, 'A30', scenarios);
    
    await context.sync();
    
    console.log('Complete financial model created successfully!');
    console.log(`- DCF Model: ${dcfResult.range}`);
    console.log(`- Scenario Analysis: ${scenarioResult.range}`);
    console.log(`- Total Formulas: ${dcfResult.formulaCount + scenarioResult.formulaCount}`);
  });
}

// Export examples for use
export {
  exampleCreateDCFModel,
  exampleCreateScenarioTable,
  exampleFinancialCalculations,
  exampleCalculateDCFMetrics,
  exampleFormatFinancialRange,
  exampleCompleteWorkflow
};

/**
 * Usage Instructions:
 * 
 * 1. To create a DCF model:
 *    await exampleCreateDCFModel();
 * 
 * 2. To create a scenario analysis table:
 *    await exampleCreateScenarioTable();
 * 
 * 3. To see financial calculation examples:
 *    exampleFinancialCalculations();
 * 
 * 4. To calculate metrics from data:
 *    exampleCalculateDCFMetrics();
 * 
 * 5. To format financial ranges:
 *    await exampleFormatFinancialRange();
 * 
 * 6. To run the complete workflow:
 *    await exampleCompleteWorkflow();
 */
