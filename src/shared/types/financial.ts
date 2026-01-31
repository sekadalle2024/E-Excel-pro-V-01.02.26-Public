/**
 * Financial modeling types
 */

export type FinancialModelType = 'dcf' | 'lbo' | 'scenario' | 'sensitivity' | 'custom';

export interface FinancialIntent {
  modelType: FinancialModelType;
  parameters: Record<string, any>;
  targetWorksheet?: string;
  targetRange?: string;
  description?: string;
}

export interface FinancialModel {
  id: string;
  type: FinancialModelType;
  name: string;
  description?: string;
  parameters: ModelParameters;
  ranges: ModelRanges;
  formulas: FormulaDefinition[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ModelParameters {
  // DCF parameters
  discountRate?: number;
  terminalGrowthRate?: number;
  projectionYears?: number;
  
  // LBO parameters
  purchasePrice?: number;
  debtAmount?: number;
  equityAmount?: number;
  exitMultiple?: number;
  
  // Scenario parameters
  scenarios?: ScenarioDefinition[];
  variables?: VariableDefinition[];
  
  // Custom parameters
  [key: string]: any;
}

export interface ModelRanges {
  input?: string;
  calculations?: string;
  output?: string;
  summary?: string;
}

export interface FormulaDefinition {
  cell: string;
  formula: string;
  description?: string;
  dependencies?: string[];
}

export interface ScenarioDefinition {
  name: string;
  variables: Record<string, number>;
  description?: string;
}

export interface VariableDefinition {
  name: string;
  baseValue: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export interface DCFModel {
  projectionYears: number;
  discountRate: number;
  terminalGrowthRate: number;
  cashFlows: number[];
  npv?: number;
  irr?: number;
}

export interface LBOModel {
  purchasePrice: number;
  debtAmount: number;
  equityAmount: number;
  exitMultiple: number;
  exitYear: number;
  irr?: number;
  moic?: number; // Multiple on Invested Capital
}

export interface SensitivityAnalysis {
  variable1: VariableDefinition;
  variable2: VariableDefinition;
  outputMetric: string;
  results: number[][];
}

export interface FinancialMetrics {
  npv?: number;
  irr?: number;
  wacc?: number;
  moic?: number;
  paybackPeriod?: number;
  [key: string]: number | undefined;
}
