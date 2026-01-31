/**
 * Excel-specific types for Office.js operations
 */

export interface ExecutionResult {
  success: boolean;
  data?: any;
  error?: string;
  executionTime?: number;
  affectedRanges?: string[];
  summary?: ExecutionSummary;
}

export interface ExecutionSummary {
  rangesCreated: string[];
  formulasAdded: number;
  cellsModified: number;
  chartsCreated?: number;
  tablesCreated?: number;
  metrics?: Record<string, number>;
}

export interface WorksheetInfo {
  id: string;
  name: string;
  position: number;
  visibility: 'visible' | 'hidden' | 'veryHidden';
}

export interface WorkbookSnapshot {
  worksheets: WorksheetInfo[];
  activeWorksheet: string;
  namedRanges: NamedRangeInfo[];
  timestamp: Date;
}

export interface NamedRangeInfo {
  name: string;
  address: string;
  worksheetName: string;
}

export interface RangeData {
  address: string;
  values: any[][];
  formulas?: string[][];
  numberFormat?: string[][];
}

export interface CellFormat {
  fill?: {
    color: string;
  };
  font?: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    color?: string;
  };
  borders?: {
    top?: BorderStyle;
    bottom?: BorderStyle;
    left?: BorderStyle;
    right?: BorderStyle;
  };
  numberFormat?: string;
  horizontalAlignment?: 'left' | 'center' | 'right' | 'justify';
  verticalAlignment?: 'top' | 'center' | 'bottom';
}

export interface BorderStyle {
  style: 'none' | 'continuous' | 'dash' | 'dashDot' | 'dashDotDot' | 'dot' | 'double' | 'slantDashDot';
  color?: string;
  weight?: 'hairline' | 'thin' | 'medium' | 'thick';
}

export interface ChartData {
  type: 'line' | 'column' | 'bar' | 'pie' | 'scatter' | 'area';
  dataRange: string;
  title?: string;
  position?: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

export interface TableData {
  name: string;
  range: string;
  hasHeaders: boolean;
  style?: string;
}
