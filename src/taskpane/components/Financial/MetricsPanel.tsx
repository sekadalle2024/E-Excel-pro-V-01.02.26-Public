/**
 * MetricsPanel Component - Display calculated financial metrics
 * 
 * Features:
 * - Display NPV, IRR, WACC and other financial metrics
 * - Format numbers with proper currency and percentage formatting
 * - Tooltips explaining each metric
 * - Real-time updates when Excel data changes
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Text,
  Tooltip,
  Spinner,
  makeStyles,
  tokens,
  shorthands,
} from '@fluentui/react-components';
import { Info16Regular } from '@fluentui/react-icons';
import { FinancialMetrics } from '../../../shared/types/financial';
import { formatCurrency, formatPercentage, formatNumber } from '../../../shared/utils/formatting';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    ...shorthands.gap('12px'),
    ...shorthands.padding('16px'),
  },
  header: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    marginBottom: '8px',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    ...shorthands.gap('12px'),
  },
  metricCard: {
    ...shorthands.padding('16px'),
    backgroundColor: tokens.colorNeutralBackground1,
    ...shorthands.borderRadius(tokens.borderRadiusMedium),
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
    display: 'flex',
    flexDirection: 'column',
    ...shorthands.gap('8px'),
  },
  metricHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shorthands.gap('8px'),
  },
  metricLabel: {
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground2,
  },
  metricValue: {
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  metricValuePositive: {
    color: tokens.colorPaletteGreenForeground1,
  },
  metricValueNegative: {
    color: tokens.colorPaletteRedForeground1,
  },
  infoIcon: {
    color: tokens.colorNeutralForeground3,
    cursor: 'pointer',
    '&:hover': {
      color: tokens.colorNeutralForeground2,
    },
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
  lastUpdated: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    marginTop: '8px',
  },
});

interface MetricDefinition {
  key: keyof FinancialMetrics;
  label: string;
  description: string;
  format: 'currency' | 'percentage' | 'number' | 'multiplier';
  isPositiveGood?: boolean;
}

const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    key: 'npv',
    label: 'NPV',
    description: 'Net Present Value - The difference between the present value of cash inflows and outflows. A positive NPV indicates a profitable investment.',
    format: 'currency',
    isPositiveGood: true,
  },
  {
    key: 'irr',
    label: 'IRR',
    description: 'Internal Rate of Return - The discount rate that makes the NPV of all cash flows equal to zero. Higher IRR indicates better investment returns.',
    format: 'percentage',
    isPositiveGood: true,
  },
  {
    key: 'wacc',
    label: 'WACC',
    description: 'Weighted Average Cost of Capital - The average rate a company expects to pay to finance its assets. Used as the discount rate in DCF models.',
    format: 'percentage',
    isPositiveGood: false,
  },
  {
    key: 'moic',
    label: 'MOIC',
    description: 'Multiple on Invested Capital - The ratio of total value to invested capital. A MOIC of 2.0x means you doubled your investment.',
    format: 'multiplier',
    isPositiveGood: true,
  },
  {
    key: 'paybackPeriod',
    label: 'Payback Period',
    description: 'The time required to recover the initial investment. Measured in years. Shorter payback periods are generally preferred.',
    format: 'number',
    isPositiveGood: false,
  },
];

export interface MetricsPanelProps {
  metrics: FinancialMetrics | null;
  isLoading?: boolean;
  onRefresh?: () => void;
  autoRefresh?: boolean;
  refreshInterval?: number; // milliseconds
}

export const MetricsPanel: React.FC<MetricsPanelProps> = ({
  metrics,
  isLoading = false,
  onRefresh,
  autoRefresh = false,
  refreshInterval = 5000,
}) => {
  const styles = useStyles();
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Auto-refresh functionality
  useEffect(() => {
    if (autoRefresh && onRefresh) {
      const interval = setInterval(() => {
        onRefresh();
      }, refreshInterval);

      return () => clearInterval(interval);
    }
  }, [autoRefresh, onRefresh, refreshInterval]);

  // Update last updated timestamp when metrics change
  useEffect(() => {
    if (metrics) {
      setLastUpdated(new Date());
    }
  }, [metrics]);

  const formatMetricValue = useCallback((value: number | undefined, format: MetricDefinition['format']): string => {
    if (value === undefined || value === null) {
      return 'N/A';
    }

    switch (format) {
      case 'currency':
        return formatCurrency(value);
      case 'percentage':
        return formatPercentage(value);
      case 'multiplier':
        return `${formatNumber(value, 2)}x`;
      case 'number':
        return formatNumber(value, 2);
      default:
        return String(value);
    }
  }, []);

  const getValueColorClass = useCallback((
    value: number | undefined,
    isPositiveGood: boolean | undefined
  ): string => {
    if (value === undefined || value === null || isPositiveGood === undefined) {
      return '';
    }

    const isPositive = value > 0;
    if (isPositiveGood) {
      return isPositive ? styles.metricValuePositive : styles.metricValueNegative;
    } else {
      return isPositive ? styles.metricValueNegative : styles.metricValuePositive;
    }
  }, [styles.metricValuePositive, styles.metricValueNegative]);

  if (isLoading) {
    return (
      <div className={styles.container}>
        <Text className={styles.header}>Financial Metrics</Text>
        <div className={styles.loadingContainer}>
          <Spinner label="Loading metrics..." />
        </div>
      </div>
    );
  }

  if (!metrics || Object.keys(metrics).length === 0) {
    return (
      <div className={styles.container}>
        <Text className={styles.header}>Financial Metrics</Text>
        <div className={styles.emptyState}>
          <Text>No metrics available. Execute a financial model to see calculated metrics.</Text>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Text className={styles.header}>Financial Metrics</Text>
      
      <div className={styles.metricsGrid}>
        {METRIC_DEFINITIONS.map((definition) => {
          const value = metrics[definition.key];
          
          // Only show metrics that have values
          if (value === undefined || value === null) {
            return null;
          }

          return (
            <Card key={definition.key} className={styles.metricCard}>
              <div className={styles.metricHeader}>
                <Text className={styles.metricLabel}>{definition.label}</Text>
                <Tooltip
                  content={definition.description}
                  relationship="description"
                  positioning="above"
                >
                  <Info16Regular className={styles.infoIcon} />
                </Tooltip>
              </div>
              <Text
                className={`${styles.metricValue} ${getValueColorClass(value, definition.isPositiveGood)}`}
              >
                {formatMetricValue(value, definition.format)}
              </Text>
            </Card>
          );
        })}
      </div>

      {lastUpdated && (
        <Text className={styles.lastUpdated}>
          Last updated: {lastUpdated.toLocaleTimeString()}
        </Text>
      )}
    </div>
  );
};
