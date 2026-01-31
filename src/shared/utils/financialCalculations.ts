/**
 * Financial Calculation Utilities
 * 
 * Provides functions for calculating financial metrics using Excel formulas.
 * These utilities generate Excel formula strings that can be inserted into cells.
 */

import type { FinancialMetrics, DCFModel, ScenarioDefinition } from '../types/financial';

/**
 * Generate Excel XNPV formula for Net Present Value calculation
 * 
 * @param discountRate - The discount rate (as decimal, e.g., 0.10 for 10%)
 * @param cashFlowRange - Excel range containing cash flows (e.g., "B2:B6")
 * @param dateRange - Excel range containing dates (e.g., "A2:A6")
 * @returns Excel formula string
 * 
 * @example
 * calculateNPV(0.10, "B2:B6", "A2:A6")
 * // Returns: "=XNPV(0.1,B2:B6,A2:A6)"
 */
export function calculateNPV(
  discountRate: number,
  cashFlowRange: string,
  dateRange: string
): string {
  return `=XNPV(${discountRate},${cashFlowRange},${dateRange})`;
}

/**
 * Generate Excel NPV formula (for evenly spaced periods)
 * 
 * @param discountRate - The discount rate (as decimal)
 * @param cashFlowRange - Excel range containing cash flows
 * @returns Excel formula string
 */
export function calculateSimpleNPV(
  discountRate: number,
  cashFlowRange: string
): string {
  return `=NPV(${discountRate},${cashFlowRange})`;
}

/**
 * Generate Excel XIRR formula for Internal Rate of Return calculation
 * 
 * @param cashFlowRange - Excel range containing cash flows (e.g., "B2:B6")
 * @param dateRange - Excel range containing dates (e.g., "A2:A6")
 * @param guess - Optional initial guess for IRR (default: 0.1)
 * @returns Excel formula string
 * 
 * @example
 * calculateIRR("B2:B6", "A2:A6")
 * // Returns: "=XIRR(B2:B6,A2:A6,0.1)"
 */
export function calculateIRR(
  cashFlowRange: string,
  dateRange: string,
  guess: number = 0.1
): string {
  return `=XIRR(${cashFlowRange},${dateRange},${guess})`;
}

/**
 * Generate Excel IRR formula (for evenly spaced periods)
 * 
 * @param cashFlowRange - Excel range containing cash flows
 * @param guess - Optional initial guess for IRR
 * @returns Excel formula string
 */
export function calculateSimpleIRR(
  cashFlowRange: string,
  guess: number = 0.1
): string {
  return `=IRR(${cashFlowRange},${guess})`;
}

/**
 * Calculate Weighted Average Cost of Capital (WACC)
 * 
 * @param equityValue - Market value of equity
 * @param debtValue - Market value of debt
 * @param costOfEquity - Cost of equity (as decimal)
 * @param costOfDebt - Cost of debt (as decimal)
 * @param taxRate - Corporate tax rate (as decimal)
 * @returns WACC as decimal
 * 
 * @example
 * calculateWACC(1000000, 500000, 0.12, 0.06, 0.25)
 * // Returns: 0.09 (9%)
 */
export function calculateWACC(
  equityValue: number,
  debtValue: number,
  costOfEquity: number,
  costOfDebt: number,
  taxRate: number
): number {
  const totalValue = equityValue + debtValue;
  const equityWeight = equityValue / totalValue;
  const debtWeight = debtValue / totalValue;
  
  const wacc = (equityWeight * costOfEquity) + (debtWeight * costOfDebt * (1 - taxRate));
  return wacc;
}

/**
 * Generate Excel formula for WACC calculation
 * 
 * @param equityValueCell - Cell reference for equity value
 * @param debtValueCell - Cell reference for debt value
 * @param costOfEquityCell - Cell reference for cost of equity
 * @param costOfDebtCell - Cell reference for cost of debt
 * @param taxRateCell - Cell reference for tax rate
 * @returns Excel formula string
 */
export function generateWACCFormula(
  equityValueCell: string,
  debtValueCell: string,
  costOfEquityCell: string,
  costOfDebtCell: string,
  taxRateCell: string
): string {
  return `=(${equityValueCell}/(${equityValueCell}+${debtValueCell}))*${costOfEquityCell}+(${debtValueCell}/(${equityValueCell}+${debtValueCell}))*${costOfDebtCell}*(1-${taxRateCell})`;
}

/**
 * Generate Excel formula for terminal value calculation
 * 
 * @param finalCashFlowCell - Cell reference for final year cash flow
 * @param terminalGrowthRate - Terminal growth rate (as decimal)
 * @param discountRate - Discount rate (as decimal)
 * @returns Excel formula string
 */
export function generateTerminalValueFormula(
  finalCashFlowCell: string,
  terminalGrowthRate: number,
  discountRate: number
): string {
  return `=${finalCashFlowCell}*(1+${terminalGrowthRate})/(${discountRate}-${terminalGrowthRate})`;
}

/**
 * Generate Excel formula for present value of terminal value
 * 
 * @param terminalValueCell - Cell reference for terminal value
 * @param discountRate - Discount rate (as decimal)
 * @param years - Number of years to discount
 * @returns Excel formula string
 */
export function generatePVTerminalValueFormula(
  terminalValueCell: string,
  discountRate: number,
  years: number
): string {
  return `=${terminalValueCell}/POWER(1+${discountRate},${years})`;
}

/**
 * Generate Excel formula for free cash flow calculation
 * 
 * @param ebitdaCell - Cell reference for EBITDA
 * @param taxRateCell - Cell reference for tax rate
 * @param capexCell - Cell reference for capital expenditures
 * @param nwcChangeCell - Cell reference for change in net working capital
 * @param daCell - Cell reference for depreciation & amortization
 * @returns Excel formula string
 */
export function generateFreeCashFlowFormula(
  ebitdaCell: string,
  taxRateCell: string,
  capexCell: string,
  nwcChangeCell: string,
  daCell: string
): string {
  return `=${ebitdaCell}*(1-${taxRateCell})+${daCell}-${capexCell}-${nwcChangeCell}`;
}

/**
 * Create scenario parameter linking logic
 * 
 * @param scenarioNameCell - Cell reference for selected scenario name
 * @param scenarioTable - Range containing scenario table (e.g., "A1:D5")
 * @param scenarioColumn - Column index in scenario table (1-based)
 * @returns Excel formula string using VLOOKUP
 */
export function createScenarioLookupFormula(
  scenarioNameCell: string,
  scenarioTable: string,
  scenarioColumn: number
): string {
  // Using VLOOKUP for simplicity
  return `=VLOOKUP(${scenarioNameCell},${scenarioTable},${scenarioColumn},FALSE)`;
}

/**
 * Create scenario parameter linking using INDEX/MATCH (more flexible)
 * 
 * @param scenarioNameCell - Cell reference for selected scenario name
 * @param scenarioNamesRange - Range containing scenario names
 * @param parameterValuesRange - Range containing parameter values
 * @returns Excel formula string
 */
export function createScenarioIndexMatchFormula(
  scenarioNameCell: string,
  scenarioNamesRange: string,
  parameterValuesRange: string
): string {
  return `=INDEX(${parameterValuesRange},MATCH(${scenarioNameCell},${scenarioNamesRange},0))`;
}

/**
 * Generate Excel formula for growth rate calculation
 * 
 * @param endValueCell - Cell reference for ending value
 * @param startValueCell - Cell reference for starting value
 * @param periods - Number of periods
 * @returns Excel formula string
 */
export function generateGrowthRateFormula(
  endValueCell: string,
  startValueCell: string,
  periods: number
): string {
  return `=POWER(${endValueCell}/${startValueCell},1/${periods})-1`;
}

/**
 * Generate Excel formula for CAGR (Compound Annual Growth Rate)
 * 
 * @param endValueCell - Cell reference for ending value
 * @param startValueCell - Cell reference for starting value
 * @param years - Number of years
 * @returns Excel formula string
 */
export function generateCAGRFormula(
  endValueCell: string,
  startValueCell: string,
  years: number
): string {
  return generateGrowthRateFormula(endValueCell, startValueCell, years);
}

/**
 * Generate Excel formula for payback period calculation
 * 
 * @param initialInvestmentCell - Cell reference for initial investment
 * @param cashFlowRange - Range containing annual cash flows
 * @returns Excel formula string (returns year when cumulative CF > initial investment)
 */
export function generatePaybackPeriodFormula(
  initialInvestmentCell: string,
  cashFlowRange: string
): string {
  // This is a simplified version - actual implementation may need VBA or array formulas
  return `=MATCH(TRUE,CUMSUM(${cashFlowRange})>=${initialInvestmentCell},0)`;
}

/**
 * Generate Excel formula for debt service coverage ratio (DSCR)
 * 
 * @param ebitdaCell - Cell reference for EBITDA
 * @param debtServiceCell - Cell reference for debt service (principal + interest)
 * @returns Excel formula string
 */
export function generateDSCRFormula(
  ebitdaCell: string,
  debtServiceCell: string
): string {
  return `=${ebitdaCell}/${debtServiceCell}`;
}

/**
 * Generate Excel formula for loan payment calculation (PMT)
 * 
 * @param rate - Interest rate per period (as decimal)
 * @param nper - Number of payment periods
 * @param pv - Present value (loan amount)
 * @returns Excel formula string
 */
export function generateLoanPaymentFormula(
  rate: number | string,
  nper: number | string,
  pv: number | string
): string {
  return `=PMT(${rate},${nper},${pv})`;
}

/**
 * Helper function to convert column letter to number (A=1, B=2, etc.)
 */
export function columnLetterToNumber(letter: string): number {
  let column = 0;
  for (let i = 0; i < letter.length; i++) {
    column = column * 26 + (letter.charCodeAt(i) - 64);
  }
  return column;
}

/**
 * Helper function to convert column number to letter (1=A, 2=B, etc.)
 */
export function columnNumberToLetter(num: number): string {
  let letter = '';
  while (num > 0) {
    const remainder = (num - 1) % 26;
    letter = String.fromCharCode(65 + remainder) + letter;
    num = Math.floor((num - 1) / 26);
  }
  return letter;
}

/**
 * Parse cell reference into row and column
 */
export function parseCellReference(cell: string): { row: number; column: string; columnNumber: number } {
  const match = cell.match(/^([A-Z]+)(\d+)$/);
  if (!match) {
    throw new Error(`Invalid cell reference: ${cell}`);
  }
  return {
    column: match[1],
    row: parseInt(match[2], 10),
    columnNumber: columnLetterToNumber(match[1])
  };
}

/**
 * Create cell reference from row and column
 */
export function createCellReference(column: string | number, row: number): string {
  const col = typeof column === 'number' ? columnNumberToLetter(column) : column;
  return `${col}${row}`;
}

/**
 * Calculate financial metrics from DCF model data
 * 
 * @param model - DCF model with cash flows and parameters
 * @returns Calculated financial metrics
 */
export function calculateDCFMetrics(model: DCFModel): FinancialMetrics {
  const { cashFlows, discountRate } = model;
  
  // Calculate NPV (simplified - assumes annual periods starting from year 0)
  let npv = 0;
  for (let i = 0; i < cashFlows.length; i++) {
    npv += cashFlows[i] / Math.pow(1 + discountRate, i);
  }
  
  // Calculate IRR (simplified - using Newton-Raphson method)
  let irr = 0.1; // Initial guess
  const maxIterations = 100;
  const tolerance = 0.0001;
  
  for (let iter = 0; iter < maxIterations; iter++) {
    let npvAtRate = 0;
    let derivativeNPV = 0;
    
    for (let i = 0; i < cashFlows.length; i++) {
      npvAtRate += cashFlows[i] / Math.pow(1 + irr, i);
      derivativeNPV -= (i * cashFlows[i]) / Math.pow(1 + irr, i + 1);
    }
    
    const newIRR = irr - npvAtRate / derivativeNPV;
    
    if (Math.abs(newIRR - irr) < tolerance) {
      irr = newIRR;
      break;
    }
    
    irr = newIRR;
  }
  
  return {
    npv,
    irr: isFinite(irr) ? irr : undefined
  };
}

export default {
  calculateNPV,
  calculateSimpleNPV,
  calculateIRR,
  calculateSimpleIRR,
  calculateWACC,
  generateWACCFormula,
  generateTerminalValueFormula,
  generatePVTerminalValueFormula,
  generateFreeCashFlowFormula,
  createScenarioLookupFormula,
  createScenarioIndexMatchFormula,
  generateGrowthRateFormula,
  generateCAGRFormula,
  generatePaybackPeriodFormula,
  generateDSCRFormula,
  generateLoanPaymentFormula,
  columnLetterToNumber,
  columnNumberToLetter,
  parseCellReference,
  createCellReference,
  calculateDCFMetrics
};
