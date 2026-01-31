/**
 * Office.js type declarations for Excel Add-in
 * 
 * This file provides minimal type declarations for Office.js APIs
 * used in the Financial UI components.
 */

declare namespace Excel {
  function run<T>(
    callback: (context: ExcelContext) => Promise<T>
  ): Promise<T>;

  interface ExcelContext {
    workbook: Workbook;
    sync(): Promise<void>;
  }

  interface Workbook {
    worksheets: WorksheetCollection;
  }

  interface WorksheetCollection {
    getActiveWorksheet(): Worksheet;
    getItem(name: string): Worksheet;
  }

  interface Worksheet {
    getRange(address: string): Range;
  }

  interface Range {
    values: any[][];
    formulas?: string[][];
    numberFormat?: string[][];
    address: string;
    load(properties: string[] | string): void;
    select(): void;
  }
}

declare namespace Office {
  function onReady(callback?: (info: { host: string; platform: string }) => void): Promise<{ host: string; platform: string }>;
}
