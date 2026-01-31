/**
 * ChartRenderer Component - Visualize financial data using Recharts
 * 
 * Features:
 * - Line charts for projections
 * - Bar charts for comparisons
 * - Interactive tooltips and legends
 * - Fetch data from Excel ranges via Office.js
 */

/// <reference path="../../types/office.d.ts" />

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Text,
  Button,
  Spinner,
  Dropdown,
  Option,
  makeStyles,
  tokens,
  shorthands,
} from '@fluentui/react-components';
import { ArrowClockwise16Regular } from '@fluentui/react-icons';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency, formatPercentage, formatNumber } from '../../../shared/utils/formatting';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    ...shorthands.gap('12px'),
    ...shorthands.padding('16px'),
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '8px',
  },
  title: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    ...shorthands.gap('8px'),
  },
  chartCard: {
    ...shorthands.padding('16px'),
    backgroundColor: tokens.colorNeutralBackground1,
    ...shorthands.borderRadius(tokens.borderRadiusMedium),
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
  },
  chartContainer: {
    width: '100%',
    height: '300px',
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    ...shorthands.padding('32px'),
  },
  emptyState: {
    textAlign: 'center',
    ...shorthands.padding('32px'),
    color: tokens.colorNeutralForeground3,
  },
  errorState: {
    textAlign: 'center',
    ...shorthands.padding('32px'),
    color: tokens.colorPaletteRedForeground1,
  },
});

export type ChartType = 'line' | 'bar' | 'area';

export interface ChartDataPoint {
  name: string;
  [key: string]: string | number;
}

export interface ChartConfig {
  type: ChartType;
  dataKeys: string[];
  xAxisKey: string;
  colors?: string[];
  formatType?: 'currency' | 'percentage' | 'number';
}

export interface ChartRendererProps {
  title?: string;
  rangeAddress?: string;
  data?: ChartDataPoint[];
  config: ChartConfig;
  isLoading?: boolean;
  onRefresh?: () => void;
  autoFetch?: boolean;
}

const DEFAULT_COLORS = [
  tokens.colorPaletteBlueForeground2,
  tokens.colorPaletteGreenForeground2,
  tokens.colorPaletteDarkOrangeForeground2,
  tokens.colorPalettePurpleForeground2,
  tokens.colorPaletteRedForeground2,
];

export const ChartRenderer: React.FC<ChartRendererProps> = ({
  title = 'Financial Chart',
  rangeAddress,
  data: externalData,
  config,
  isLoading: externalLoading = false,
  onRefresh,
  autoFetch = false,
}) => {
  const styles = useStyles();
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedChartType, setSelectedChartType] = useState<ChartType>(config.type);

  /**
   * Fetch data from Excel range using Office.js
   */
  const fetchDataFromExcel = useCallback(async (address: string): Promise<ChartDataPoint[]> => {
    try {
      return await Excel.run(async (context: Excel.ExcelContext) => {
        const sheet = context.workbook.worksheets.getActiveWorksheet();
        const range = sheet.getRange(address);
        
        range.load(['values', 'address']);
        await context.sync();

        const values = range.values;
        
        if (!values || values.length === 0) {
          throw new Error('No data found in the specified range');
        }

        // First row is headers
        const headers = values[0] as string[];
        const dataRows = values.slice(1);

        // Convert to chart data format
        const data: ChartDataPoint[] = dataRows.map((row: any[]) => {
          const dataPoint: ChartDataPoint = { name: '' };
          headers.forEach((header, index) => {
            const value = row[index];
            dataPoint[header] = typeof value === 'number' ? value : String(value);
          });
          return dataPoint;
        });

        return data;
      });
    } catch (err: any) {
      console.error('Error fetching data from Excel:', err);
      throw new Error(`Failed to fetch data: ${err.message}`);
    }
  }, []);

  /**
   * Load chart data
   */
  const loadData = useCallback(async () => {
    if (externalData) {
      setChartData(externalData);
      setError(null);
      return;
    }

    if (!rangeAddress) {
      setError('No data source specified');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await fetchDataFromExcel(rangeAddress);
      setChartData(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load chart data');
      setChartData([]);
    } finally {
      setIsLoading(false);
    }
  }, [externalData, rangeAddress, fetchDataFromExcel]);

  /**
   * Auto-fetch data on mount if enabled
   */
  useEffect(() => {
    if (autoFetch && rangeAddress) {
      loadData();
    }
  }, [autoFetch, rangeAddress, loadData]);

  /**
   * Update chart data when external data changes
   */
  useEffect(() => {
    if (externalData) {
      setChartData(externalData);
    }
  }, [externalData]);

  /**
   * Handle refresh button click
   */
  const handleRefresh = useCallback(() => {
    if (onRefresh) {
      onRefresh();
    } else {
      loadData();
    }
  }, [onRefresh, loadData]);

  /**
   * Format tooltip value based on config
   */
  const formatTooltipValue = useCallback((value: number): string => {
    switch (config.formatType) {
      case 'currency':
        return formatCurrency(value);
      case 'percentage':
        return formatPercentage(value);
      case 'number':
        return formatNumber(value);
      default:
        return String(value);
    }
  }, [config.formatType]);

  /**
   * Custom tooltip component
   */
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) {
      return null;
    }

    return (
      <div
        style={{
          backgroundColor: tokens.colorNeutralBackground1,
          border: `1px solid ${tokens.colorNeutralStroke1}`,
          borderRadius: tokens.borderRadiusMedium,
          padding: '12px',
          boxShadow: tokens.shadow8,
        }}
      >
        <Text style={{ fontWeight: tokens.fontWeightSemibold, marginBottom: '8px' }}>
          {label}
        </Text>
        {payload.map((entry: any, index: number) => (
          <div key={index} style={{ marginTop: '4px' }}>
            <Text style={{ color: entry.color }}>
              {entry.name}: {formatTooltipValue(entry.value)}
            </Text>
          </div>
        ))}
      </div>
    );
  };

  /**
   * Render chart based on type
   */
  const renderChart = () => {
    const colors = config.colors || DEFAULT_COLORS;

    switch (selectedChartType) {
      case 'line':
        return (
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.colorNeutralStroke2} />
            <XAxis dataKey={config.xAxisKey} stroke={tokens.colorNeutralForeground3} />
            <YAxis stroke={tokens.colorNeutralForeground3} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {config.dataKeys.map((key, index) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            ))}
          </LineChart>
        );

      case 'bar':
        return (
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.colorNeutralStroke2} />
            <XAxis dataKey={config.xAxisKey} stroke={tokens.colorNeutralForeground3} />
            <YAxis stroke={tokens.colorNeutralForeground3} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {config.dataKeys.map((key, index) => (
              <Bar
                key={key}
                dataKey={key}
                fill={colors[index % colors.length]}
              />
            ))}
          </BarChart>
        );

      case 'area':
        return (
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.colorNeutralStroke2} />
            <XAxis dataKey={config.xAxisKey} stroke={tokens.colorNeutralForeground3} />
            <YAxis stroke={tokens.colorNeutralForeground3} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {config.dataKeys.map((key, index) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                stroke={colors[index % colors.length]}
                fill={colors[index % colors.length]}
                fillOpacity={0.6}
              />
            ))}
          </AreaChart>
        );

      default:
        return null;
    }
  };

  if (externalLoading || isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Text className={styles.title}>{title}</Text>
        </div>
        <Card className={styles.chartCard}>
          <div className={styles.loadingContainer}>
            <Spinner label="Loading chart data..." />
          </div>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Text className={styles.title}>{title}</Text>
        </div>
        <Card className={styles.chartCard}>
          <div className={styles.errorState}>
            <Text>{error}</Text>
            <Button
              appearance="primary"
              icon={<ArrowClockwise16Regular />}
              onClick={handleRefresh}
              style={{ marginTop: '16px' }}
            >
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!chartData || chartData.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Text className={styles.title}>{title}</Text>
        </div>
        <Card className={styles.chartCard}>
          <div className={styles.emptyState}>
            <Text>No data available for visualization</Text>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Text className={styles.title}>{title}</Text>
        <div className={styles.controls}>
          <Dropdown
            value={selectedChartType}
            selectedOptions={[selectedChartType]}
            onOptionSelect={(_, data) => setSelectedChartType(data.optionValue as ChartType)}
          >
            <Option value="line">Line Chart</Option>
            <Option value="bar">Bar Chart</Option>
            <Option value="area">Area Chart</Option>
          </Dropdown>
          <Button
            appearance="subtle"
            icon={<ArrowClockwise16Regular />}
            onClick={handleRefresh}
            title="Refresh chart data"
          />
        </div>
      </div>
      
      <Card className={styles.chartCard}>
        <div className={styles.chartContainer}>
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
