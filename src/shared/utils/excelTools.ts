/**
 * Excel Tools Utilities
 * 
 * Provides functions for creating ranges, setting formulas, formatting cells,
 * and building financial models in Excel using Office.js.
 * 
 * Note: These functions are designed to work with the full Office.js library at runtime.
 * The types used here (Excel.RequestContext, etc.) are from @types/office-js.
 */

import type { ScenarioDefinition } from '../types/financial';
import {
  createScenarioIndexMatchFormula,
  createCellReference,
  parseCellReference
} from './financialCalculations';

// Type definitions for Office.js (these will be provided by @types/office-js at runtime)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExcelContext = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExcelWorksheet = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExcelRange = any;

/**
 * Create a range and set its values
 * 
 * @param _context - Excel context (unused but kept for API consistency)
 * @param worksheet - Worksheet object
 * @param address - Range address (e.g., "A1:D10")
 * @param values - 2D array of values
 */
export async function createRange(
  _context: ExcelContext,
  worksheet: ExcelWorksheet,
  address: string,
  values: any[][]
): Promise<ExcelRange> {
  const range = worksheet.getRange(address);
  range.values = values;
  return range;
}

/**
 * Set formulas for a range
 * 
 * @param _context - Excel context (unused but kept for API consistency)
 * @param worksheet - Worksheet object
 * @param address - Range address
 * @param formulas - 2D array of formulas
 */
export async function setFormulas(
  _context: ExcelContext,
  worksheet: ExcelWorksheet,
  address: string,
  formulas: string[][]
): Promise<ExcelRange> {
  const range = worksheet.getRange(address);
  range.formulas = formulas;
  return range;
}

/**
 * Format a financial range with borders, number formats, and auto-fit
 * 
 * @param _context - Excel context (unused but kept for API consistency)
 * @param worksheet - Worksheet object
 * @param address - Range address
 * @param options - Formatting options
 */
export async function formatFinancialRange(
  _context: ExcelContext,
  worksheet: ExcelWorksheet,
  address: string,
  options: {
    numberFormat?: string;
    bold?: boolean;
    borders?: boolean;
    backgroundColor?: string;
    fontColor?: string;
    horizontalAlignment?: 'Left' | 'Center' | 'Right';
    autoFit?: boolean;
  } = {}
): Promise<ExcelRange> {
  const range = worksheet.getRange(address);
  
  // Apply number format
  if (options.numberFormat) {
    range.numberFormat = [[options.numberFormat]];
  }
  
  // Apply font formatting
  if (options.bold !== undefined) {
    range.format.font.bold = options.bold;
  }
  
  if (options.fontColor) {
    range.format.font.color = options.fontColor;
  }
  
  // Apply background color
  if (options.backgroundColor) {
    range.format.fill.color = options.backgroundColor;
  }
  
  // Apply alignment
  if (options.horizontalAlignment) {
    range.format.horizontalAlignment = options.horizontalAlignment;
  }
  
  // Apply borders
  if (options.borders) {
    range.format.borders.getItem('EdgeTop').style = 'Continuous';
    range.format.borders.getItem('EdgeBottom').style = 'Continuous';
    range.format.borders.getItem('EdgeLeft').style = 'Continuous';
    range.format.borders.getItem('EdgeRight').style = 'Continuous';
    range.format.borders.getItem('InsideHorizontal').style = 'Continuous';
    range.format.borders.getItem('InsideVertical').style = 'Continuous';
  }
  
  // Auto-fit columns
  if (options.autoFit) {
    range.format.autofitColumns();
  }
  
  return range;
}

/**
 * Create a DCF (Discounted Cash Flow) model in Excel
 * 
 * @param context - Excel context
 * @param worksheet - Worksheet object
 * @param startCell - Starting cell (e.g., "A1")
 * @param params - DCF model parameters
 */
export async function createDCFModel(
  context: ExcelContext,
  worksheet: ExcelWorksheet,
  startCell: string,
  params: {
    projectionYears: number;
    discountRate: number;
    terminalGrowthRate: number;
    initialRevenue?: number;
    revenueGrowthRates?: number[];
    ebitdaMargin?: number;
    taxRate?: number;
    capexPercent?: number;
    nwcPercent?: number;
    daPercent?: number;
  }
): Promise<{ range: string; summaryRange: string; formulaCount: number }> {
  const { row: startRow, columnNumber: startCol } = parseCellReference(startCell);
  
  const {
    projectionYears,
    discountRate,
    terminalGrowthRate,
    initialRevenue = 1000000,
    revenueGrowthRates = Array(projectionYears).fill(0.1),
    ebitdaMargin = 0.25,
    taxRate = 0.25,
    capexPercent = 0.05,
    nwcPercent = 0.02,
    daPercent = 0.03
  } = params;
  
  let currentRow = startRow;
  let formulaCount = 0;
  
  // Title
  const titleRange = worksheet.getRange(createCellReference(startCol, currentRow));
  titleRange.values = [['DCF Valuation Model']];
  titleRange.format.font.bold = true;
  titleRange.format.font.size = 14;
  currentRow += 2;
  
  // Assumptions section
  const assumptionsStartRow = currentRow;
  const assumptionsData = [
    ['Assumptions', ''],
    ['Discount Rate (WACC)', discountRate],
    ['Terminal Growth Rate', terminalGrowthRate],
    ['Tax Rate', taxRate],
    ['EBITDA Margin', ebitdaMargin],
    ['CapEx (% of Revenue)', capexPercent],
    ['NWC Change (% of Revenue)', nwcPercent],
    ['D&A (% of Revenue)', daPercent]
  ];
  
  const assumptionsRange = worksheet.getRange(
    `${createCellReference(startCol, currentRow)}:${createCellReference(startCol + 1, currentRow + assumptionsData.length - 1)}`
  );
  assumptionsRange.values = assumptionsData;
  
  // Format assumptions
  const assumptionsTitleRange = worksheet.getRange(createCellReference(startCol, currentRow));
  assumptionsTitleRange.format.font.bold = true;
  
  const assumptionsValuesRange = worksheet.getRange(
    `${createCellReference(startCol + 1, currentRow + 1)}:${createCellReference(startCol + 1, currentRow + assumptionsData.length - 1)}`
  );
  assumptionsValuesRange.numberFormat = [['0.0%']];
  
  currentRow += assumptionsData.length + 2;
  
  // Projection table headers
  const projectionStartRow = currentRow;
  const headers = ['Year', ...Array.from({ length: projectionYears }, (_, i) => `Year ${i + 1}`)];
  const headerRange = worksheet.getRange(
    `${createCellReference(startCol, currentRow)}:${createCellReference(startCol + projectionYears, currentRow)}`
  );
  headerRange.values = [headers];
  headerRange.format.font.bold = true;
  headerRange.format.fill.color = '#4472C4';
  headerRange.format.font.color = '#FFFFFF';
  currentRow++;
  
  // Revenue row
  const revenueRow = currentRow;
  let prevRevenueCell = '';
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, revenueRow);
    if (year === 0) {
      // First year: use initial revenue
      worksheet.getRange(cellRef).values = [[initialRevenue]];
      prevRevenueCell = cellRef;
    } else {
      // Subsequent years: grow from previous year
      const growthRate = revenueGrowthRates[year] || 0.1;
      worksheet.getRange(cellRef).formulas = [[`=${prevRevenueCell}*(1+${growthRate})`]];
      prevRevenueCell = cellRef;
      formulaCount++;
    }
  }
  
  worksheet.getRange(createCellReference(startCol, revenueRow)).values = [['Revenue']];
  currentRow++;
  
  // EBITDA row
  const ebitdaRow = currentRow;
  worksheet.getRange(createCellReference(startCol, ebitdaRow)).values = [['EBITDA']];
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, ebitdaRow);
    const revenueCell = createCellReference(startCol + year + 1, revenueRow);
    const marginCell = createCellReference(startCol + 1, assumptionsStartRow + 4);
    worksheet.getRange(cellRef).formulas = [[`=${revenueCell}*${marginCell}`]];
    formulaCount++;
  }
  currentRow++;
  
  // D&A row
  const daRow = currentRow;
  worksheet.getRange(createCellReference(startCol, daRow)).values = [['D&A']];
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, daRow);
    const revenueCell = createCellReference(startCol + year + 1, revenueRow);
    const daPercentCell = createCellReference(startCol + 1, assumptionsStartRow + 7);
    worksheet.getRange(cellRef).formulas = [[`=${revenueCell}*${daPercentCell}`]];
    formulaCount++;
  }
  currentRow++;
  
  // EBIT row
  const ebitRow = currentRow;
  worksheet.getRange(createCellReference(startCol, ebitRow)).values = [['EBIT']];
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, ebitRow);
    const ebitdaCell = createCellReference(startCol + year + 1, ebitdaRow);
    const daCell = createCellReference(startCol + year + 1, daRow);
    worksheet.getRange(cellRef).formulas = [[`=${ebitdaCell}-${daCell}`]];
    formulaCount++;
  }
  currentRow++;
  
  // Tax row
  const taxRow = currentRow;
  worksheet.getRange(createCellReference(startCol, taxRow)).values = [['Tax']];
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, taxRow);
    const ebitCell = createCellReference(startCol + year + 1, ebitRow);
    const taxRateCell = createCellReference(startCol + 1, assumptionsStartRow + 3);
    worksheet.getRange(cellRef).formulas = [[`=${ebitCell}*${taxRateCell}`]];
    formulaCount++;
  }
  currentRow++;
  
  // NOPAT row
  const nopatRow = currentRow;
  worksheet.getRange(createCellReference(startCol, nopatRow)).values = [['NOPAT']];
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, nopatRow);
    const ebitCell = createCellReference(startCol + year + 1, ebitRow);
    const taxCell = createCellReference(startCol + year + 1, taxRow);
    worksheet.getRange(cellRef).formulas = [[`=${ebitCell}-${taxCell}`]];
    formulaCount++;
  }
  currentRow++;
  
  // CapEx row
  const capexRow = currentRow;
  worksheet.getRange(createCellReference(startCol, capexRow)).values = [['CapEx']];
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, capexRow);
    const revenueCell = createCellReference(startCol + year + 1, revenueRow);
    const capexPercentCell = createCellReference(startCol + 1, assumptionsStartRow + 5);
    worksheet.getRange(cellRef).formulas = [[`=${revenueCell}*${capexPercentCell}`]];
    formulaCount++;
  }
  currentRow++;
  
  // NWC Change row
  const nwcRow = currentRow;
  worksheet.getRange(createCellReference(startCol, nwcRow)).values = [['NWC Change']];
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, nwcRow);
    const revenueCell = createCellReference(startCol + year + 1, revenueRow);
    const nwcPercentCell = createCellReference(startCol + 1, assumptionsStartRow + 6);
    worksheet.getRange(cellRef).formulas = [[`=${revenueCell}*${nwcPercentCell}`]];
    formulaCount++;
  }
  currentRow++;
  
  // Free Cash Flow row
  const fcfRow = currentRow;
  worksheet.getRange(createCellReference(startCol, fcfRow)).values = [['Free Cash Flow']];
  worksheet.getRange(createCellReference(startCol, fcfRow)).format.font.bold = true;
  
  for (let year = 0; year < projectionYears; year++) {
    const cellRef = createCellReference(startCol + year + 1, fcfRow);
    const nopatCell = createCellReference(startCol + year + 1, nopatRow);
    const daCell = createCellReference(startCol + year + 1, daRow);
    const capexCell = createCellReference(startCol + year + 1, capexRow);
    const nwcCell = createCellReference(startCol + year + 1, nwcRow);
    worksheet.getRange(cellRef).formulas = [[`=${nopatCell}+${daCell}-${capexCell}-${nwcCell}`]];
    formulaCount++;
  }
  currentRow += 2;
  
  // Terminal Value calculation
  const terminalValueRow = currentRow;
  worksheet.getRange(createCellReference(startCol, terminalValueRow)).values = [['Terminal Value']];
  const lastFCFCell = createCellReference(startCol + projectionYears, fcfRow);
  const terminalGrowthCell = createCellReference(startCol + 1, assumptionsStartRow + 2);
  const discountRateCell = createCellReference(startCol + 1, assumptionsStartRow + 1);
  const terminalValueCell = createCellReference(startCol + 1, terminalValueRow);
  worksheet.getRange(terminalValueCell).formulas = [[`=${lastFCFCell}*(1+${terminalGrowthCell})/(${discountRateCell}-${terminalGrowthCell})`]];
  formulaCount++;
  currentRow++;
  
  // PV of Terminal Value
  const pvTerminalRow = currentRow;
  worksheet.getRange(createCellReference(startCol, pvTerminalRow)).values = [['PV of Terminal Value']];
  const pvTerminalCell = createCellReference(startCol + 1, pvTerminalRow);
  worksheet.getRange(pvTerminalCell).formulas = [[`=${terminalValueCell}/POWER(1+${discountRateCell},${projectionYears})`]];
  formulaCount++;
  currentRow++;
  
  // NPV of FCF
  const npvFCFRow = currentRow;
  worksheet.getRange(createCellReference(startCol, npvFCFRow)).values = [['NPV of FCF']];
  const fcfRangeAddress = `${createCellReference(startCol + 1, fcfRow)}:${createCellReference(startCol + projectionYears, fcfRow)}`;
  const npvFCFCell = createCellReference(startCol + 1, npvFCFRow);
  worksheet.getRange(npvFCFCell).formulas = [[`=NPV(${discountRateCell},${fcfRangeAddress})`]];
  formulaCount++;
  currentRow++;
  
  // Enterprise Value
  const evRow = currentRow;
  worksheet.getRange(createCellReference(startCol, evRow)).values = [['Enterprise Value']];
  worksheet.getRange(createCellReference(startCol, evRow)).format.font.bold = true;
  const evCell = createCellReference(startCol + 1, evRow);
  worksheet.getRange(evCell).formulas = [[`=${npvFCFCell}+${pvTerminalCell}`]];
  formulaCount++;
  
  // Format all currency cells
  const projectionRange = `${createCellReference(startCol + 1, revenueRow)}:${createCellReference(startCol + projectionYears, fcfRow)}`;
  worksheet.getRange(projectionRange).numberFormat = [['$#,##0']];
  
  const summaryRange = `${createCellReference(startCol + 1, terminalValueRow)}:${createCellReference(startCol + 1, evRow)}`;
  worksheet.getRange(summaryRange).numberFormat = [['$#,##0']];
  
  // Apply borders to projection table
  const tableRange = `${createCellReference(startCol, projectionStartRow)}:${createCellReference(startCol + projectionYears, fcfRow)}`;
  await formatFinancialRange(context, worksheet, tableRange, {
    borders: true,
    autoFit: true
  });
  
  const fullRange = `${startCell}:${createCellReference(startCol + projectionYears, evRow)}`;
  
  return {
    range: fullRange,
    summaryRange: `${createCellReference(startCol, terminalValueRow)}:${createCellReference(startCol + 1, evRow)}`,
    formulaCount
  };
}

/**
 * Create a scenario analysis table with data validation dropdowns
 * 
 * @param context - Excel context
 * @param worksheet - Worksheet object
 * @param startCell - Starting cell (e.g., "A1")
 * @param scenarios - Array of scenario definitions
 */
export async function createScenarioTable(
  context: ExcelContext,
  worksheet: ExcelWorksheet,
  startCell: string,
  scenarios: ScenarioDefinition[]
): Promise<{ range: string; dropdownCell: string; formulaCount: number }> {
  const { row: startRow, columnNumber: startCol } = parseCellReference(startCell);
  
  let currentRow = startRow;
  let formulaCount = 0;
  
  // Title
  const titleRange = worksheet.getRange(createCellReference(startCol, currentRow));
  titleRange.values = [['Scenario Analysis']];
  titleRange.format.font.bold = true;
  titleRange.format.font.size = 14;
  currentRow += 2;
  
  // Scenario selector
  const selectorRow = currentRow;
  worksheet.getRange(createCellReference(startCol, selectorRow)).values = [['Selected Scenario:']];
  worksheet.getRange(createCellReference(startCol, selectorRow)).format.font.bold = true;
  
  const dropdownCell = createCellReference(startCol + 1, selectorRow);
  const dropdownRange = worksheet.getRange(dropdownCell);
  
  // Set default value
  dropdownRange.values = [[scenarios[0]?.name || 'Base Case']];
  
  // Create data validation list
  const scenarioNames = scenarios.map(s => s.name).join(',');
  const validation = dropdownRange.dataValidation;
  validation.rule = {
    list: {
      inCellDropDown: true,
      source: scenarioNames
    }
  };
  
  currentRow += 2;
  
  // Scenario table
  const tableStartRow = currentRow;
  
  // Get all unique variable names
  const variableNames = new Set<string>();
  scenarios.forEach(scenario => {
    Object.keys(scenario.variables).forEach(varName => variableNames.add(varName));
  });
  
  const variables = Array.from(variableNames);
  
  // Create headers
  const headers = ['Variable', ...scenarios.map(s => s.name)];
  const headerRange = worksheet.getRange(
    `${createCellReference(startCol, currentRow)}:${createCellReference(startCol + scenarios.length, currentRow)}`
  );
  headerRange.values = [headers];
  headerRange.format.font.bold = true;
  headerRange.format.fill.color = '#70AD47';
  headerRange.format.font.color = '#FFFFFF';
  currentRow++;
  
  // Create variable rows
  const variableStartRow = currentRow;
  variables.forEach((varName) => {
    const rowData: any[] = [varName];
    scenarios.forEach(scenario => {
      rowData.push(scenario.variables[varName] ?? 0);
    });
    
    const rowRange = worksheet.getRange(
      `${createCellReference(startCol, currentRow)}:${createCellReference(startCol + scenarios.length, currentRow)}`
    );
    rowRange.values = [rowData];
    currentRow++;
  });
  
  currentRow++;
  
  // Current values section (linked to selected scenario)
  const currentValuesRow = currentRow;
  worksheet.getRange(createCellReference(startCol, currentValuesRow)).values = [['Current Values']];
  worksheet.getRange(createCellReference(startCol, currentValuesRow)).format.font.bold = true;
  currentRow++;
  
  // Create lookup formulas for each variable
  variables.forEach((varName, varIndex) => {
    worksheet.getRange(createCellReference(startCol, currentRow)).values = [[varName]];
    
    const valueCell = createCellReference(startCol + 1, currentRow);
    const scenarioNamesRange = `${createCellReference(startCol + 1, tableStartRow)}:${createCellReference(startCol + scenarios.length, tableStartRow)}`;
    const variableValuesRange = `${createCellReference(startCol + 1, variableStartRow + varIndex)}:${createCellReference(startCol + scenarios.length, variableStartRow + varIndex)}`;
    
    // Use INDEX/MATCH to lookup value based on selected scenario
    worksheet.getRange(valueCell).formulas = [[createScenarioIndexMatchFormula(dropdownCell, scenarioNamesRange, variableValuesRange)]];
    formulaCount++;
    
    currentRow++;
  });
  
  // Format the table
  const tableRange = `${createCellReference(startCol, tableStartRow)}:${createCellReference(startCol + scenarios.length, variableStartRow + variables.length - 1)}`;
  await formatFinancialRange(context, worksheet, tableRange, {
    borders: true,
    autoFit: true
  });
  
  // Format current values section
  const currentValuesRange = `${createCellReference(startCol, currentValuesRow)}:${createCellReference(startCol + 1, currentRow - 1)}`;
  await formatFinancialRange(context, worksheet, currentValuesRange, {
    borders: true,
    backgroundColor: '#FFF2CC'
  });
  
  const fullRange = `${startCell}:${createCellReference(startCol + scenarios.length, currentRow - 1)}`;
  
  return {
    range: fullRange,
    dropdownCell,
    formulaCount
  };
}

/**
 * Apply standard financial formatting to a range
 * 
 * @param _context - Excel context (unused but kept for API consistency)
 * @param worksheet - Worksheet object
 * @param address - Range address
 * @param formatType - Type of formatting ('currency', 'percentage', 'number', 'accounting')
 */
export async function applyFinancialFormat(
  _context: ExcelContext,
  worksheet: ExcelWorksheet,
  address: string,
  formatType: 'currency' | 'percentage' | 'number' | 'accounting' = 'currency'
): Promise<void> {
  const range = worksheet.getRange(address);
  
  const formats: Record<string, string> = {
    currency: '$#,##0.00',
    percentage: '0.00%',
    number: '#,##0.00',
    accounting: '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)'
  };
  
  range.numberFormat = [[formats[formatType]]];
}

/**
 * Create a named range
 * 
 * @param context - Excel context
 * @param worksheet - Worksheet object
 * @param name - Name for the range
 * @param address - Range address
 */
export async function createNamedRange(
  context: ExcelContext,
  worksheet: ExcelWorksheet,
  name: string,
  address: string
): Promise<void> {
  const range = worksheet.getRange(address);
  range.load('address');
  await context.sync();
  
  // Add named range to workbook
  context.workbook.names.add(name, range);
}

/**
 * Merge cells in a range
 * 
 * @param _context - Excel context (unused but kept for API consistency)
 * @param worksheet - Worksheet object
 * @param address - Range address
 * @param across - If true, merge across (horizontally), otherwise merge all
 */
export async function mergeCells(
  _context: ExcelContext,
  worksheet: ExcelWorksheet,
  address: string,
  across: boolean = false
): Promise<void> {
  const range = worksheet.getRange(address);
  range.merge(across);
}

export default {
  createRange,
  setFormulas,
  formatFinancialRange,
  createDCFModel,
  createScenarioTable,
  applyFinancialFormat,
  createNamedRange,
  mergeCells
};
