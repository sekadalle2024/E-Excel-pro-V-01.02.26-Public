/**
 * Demo: Financial UI Components
 * 
 * This file demonstrates how to use the Financial UI components:
 * - ModelViewer: Display created financial models
 * - MetricsPanel: Show calculated financial metrics
 * - ChartRenderer: Visualize financial data
 */

import React from 'react';
import { ModelViewer, MetricsPanel, ChartRenderer } from './src/taskpane/components/Financial';
import type { FinancialModel } from './src/shared/types/financial';
import type { FinancialMetrics } from './src/shared/types/financial';
import type { ChartDataPoint } from './src/taskpane/components/Financial';

// Example: ModelViewer Component
function ModelViewerDemo() {
  const sampleModels: FinancialModel[] = [
    {
      id: '1',
      type: 'dcf',
      name: 'Tech Company Valuation',
      description: '5-year DCF model with 10% discount rate',
      parameters: {
        discountRate: 0.10,
        terminalGrowthRate: 0.03,
        projectionYears: 5,
      },
      ranges: {
        input: 'Sheet1!A1:B10',
        calculations: 'Sheet1!D1:F20',
        output: 'Sheet1!H1:J15',
        summary: 'Sheet1!L1:M5',
      },
      formulas: [
        {
          cell: 'H5',
          formula: '=NPV(B2, D5:D9) + D10/(B2-B3)',
          description: 'Enterprise Value calculation using DCF method',
        },
        {
          cell: 'H6',
          formula: '=IRR(D5:D10)',
          description: 'Internal Rate of Return',
        },
      ],
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      type: 'scenario',
      name: 'Revenue Scenarios',
      description: 'Best, base, and worst case revenue projections',
      parameters: {
        scenarios: [
          { name: 'Best Case', variables: { growth: 0.25, margin: 0.35 } },
          { name: 'Base Case', variables: { growth: 0.15, margin: 0.28 } },
          { name: 'Worst Case', variables: { growth: 0.05, margin: 0.20 } },
        ],
      },
      ranges: {
        input: 'Sheet2!A1:C5',
        output: 'Sheet2!E1:G10',
      },
      formulas: [
        {
          cell: 'E5',
          formula: '=C5*(1+$B$2)',
          description: 'Revenue projection with growth rate',
        },
      ],
      createdAt: new Date('2024-01-16'),
      updatedAt: new Date('2024-01-16'),
    },
  ];

  const handleModelSelect = (model: FinancialModel) => {
    console.log('Selected model:', model);
  };

  const handleNavigateToRange = (rangeAddress: string) => {
    console.log('Navigating to range:', rangeAddress);
  };

  return (
    <ModelViewer
      models={sampleModels}
      onModelSelect={handleModelSelect}
      onNavigateToRange={handleNavigateToRange}
    />
  );
}

// Example: MetricsPanel Component
function MetricsPanelDemo() {
  const sampleMetrics: FinancialMetrics = {
    npv: 1250000,
    irr: 0.185,
    wacc: 0.095,
    moic: 2.4,
    paybackPeriod: 3.2,
  };

  const handleRefresh = () => {
    console.log('Refreshing metrics...');
    // Fetch updated metrics from Excel
  };

  return (
    <MetricsPanel
      metrics={sampleMetrics}
      isLoading={false}
      onRefresh={handleRefresh}
      autoRefresh={true}
      refreshInterval={5000}
    />
  );
}

// Example: ChartRenderer Component
function ChartRendererDemo() {
  // Example 1: Line chart with static data
  const projectionData: ChartDataPoint[] = [
    { name: 'Year 1', Revenue: 1000000, EBITDA: 250000, 'Free Cash Flow': 180000 },
    { name: 'Year 2', Revenue: 1150000, EBITDA: 310000, 'Free Cash Flow': 225000 },
    { name: 'Year 3', Revenue: 1320000, EBITDA: 380000, 'Free Cash Flow': 280000 },
    { name: 'Year 4', Revenue: 1520000, EBITDA: 470000, 'Free Cash Flow': 350000 },
    { name: 'Year 5', Revenue: 1750000, EBITDA: 580000, 'Free Cash Flow': 435000 },
  ];

  return (
    <div>
      {/* Line chart for projections */}
      <ChartRenderer
        title="5-Year Financial Projections"
        data={projectionData}
        config={{
          type: 'line',
          dataKeys: ['Revenue', 'EBITDA', 'Free Cash Flow'],
          xAxisKey: 'name',
          formatType: 'currency',
        }}
      />

      {/* Bar chart for comparisons */}
      <ChartRenderer
        title="Scenario Comparison"
        data={[
          { name: 'Best Case', NPV: 2500000, IRR: 0.22 },
          { name: 'Base Case', NPV: 1250000, IRR: 0.185 },
          { name: 'Worst Case', NPV: 450000, IRR: 0.12 },
        ]}
        config={{
          type: 'bar',
          dataKeys: ['NPV'],
          xAxisKey: 'name',
          formatType: 'currency',
        }}
      />

      {/* Chart with Excel range (auto-fetch) */}
      <ChartRenderer
        title="Revenue by Quarter"
        rangeAddress="Sheet1!A1:B5"
        config={{
          type: 'area',
          dataKeys: ['Revenue'],
          xAxisKey: 'Quarter',
          formatType: 'currency',
        }}
        autoFetch={true}
      />
    </div>
  );
}

// Example: Complete Financial Dashboard
function FinancialDashboard() {
  const [models, setModels] = React.useState<FinancialModel[]>([]);
  const [metrics, setMetrics] = React.useState<FinancialMetrics | null>(null);
  const [selectedModel, setSelectedModel] = React.useState<FinancialModel | null>(null);

  const handleModelSelect = (model: FinancialModel) => {
    setSelectedModel(model);
    // Load metrics for selected model
    // This would typically fetch from Excel or backend
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px' }}>
      {/* Metrics Panel at the top */}
      <MetricsPanel metrics={metrics} isLoading={false} />

      {/* Model Viewer */}
      <ModelViewer models={models} onModelSelect={handleModelSelect} />

      {/* Charts for selected model */}
      {selectedModel && (
        <>
          <ChartRenderer
            title={`${selectedModel.name} - Projections`}
            rangeAddress={selectedModel.ranges.output}
            config={{
              type: 'line',
              dataKeys: ['Value'],
              xAxisKey: 'Period',
              formatType: 'currency',
            }}
            autoFetch={true}
          />
        </>
      )}
    </div>
  );
}

export { ModelViewerDemo, MetricsPanelDemo, ChartRendererDemo, FinancialDashboard };
