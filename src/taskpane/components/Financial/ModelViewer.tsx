/**
 * ModelViewer Component - Display created financial models
 * 
 * Features:
 * - Show model metadata (name, type, created date, worksheet)
 * - List affected ranges and formulas
 * - Navigate to specific ranges in Excel
 * - Display model details and parameters
 */

/// <reference path="../../types/office.d.ts" />

import React, { useState, useCallback } from 'react';
import {
  Card,
  Text,
  Button,
  Badge,
  Divider,
  makeStyles,
  tokens,
  shorthands,
} from '@fluentui/react-components';
import {
  DocumentTable16Regular,
  Calendar16Regular,
  Location16Regular,
  ChevronRight16Regular,
  Code16Regular,
} from '@fluentui/react-icons';
import { FinancialModel, FormulaDefinition } from '../../../shared/types/financial';
import { formatDate, formatRangeAddress } from '../../../shared/utils/formatting';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    ...shorthands.gap('16px'),
    ...shorthands.padding('16px'),
  },
  header: {
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    marginBottom: '8px',
  },
  modelCard: {
    ...shorthands.padding('20px'),
    backgroundColor: tokens.colorNeutralBackground1,
    ...shorthands.borderRadius(tokens.borderRadiusMedium),
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    '&:hover': {
      ...shorthands.borderColor(tokens.colorBrandStroke1),
      boxShadow: tokens.shadow4,
    },
  },
  modelHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: '12px',
  },
  modelTitle: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  modelDescription: {
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground2,
    marginTop: '4px',
  },
  modelMeta: {
    display: 'flex',
    flexDirection: 'column',
    ...shorthands.gap('8px'),
    marginTop: '12px',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    ...shorthands.gap('8px'),
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  metaIcon: {
    color: tokens.colorNeutralForeground3,
  },
  section: {
    marginTop: '16px',
  },
  sectionTitle: {
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    marginBottom: '8px',
  },
  rangesList: {
    display: 'flex',
    flexDirection: 'column',
    ...shorthands.gap('8px'),
  },
  rangeItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shorthands.padding('8px', '12px'),
    backgroundColor: tokens.colorNeutralBackground2,
    ...shorthands.borderRadius(tokens.borderRadiusSmall),
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground2Hover,
    },
  },
  rangeLabel: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  rangeAddress: {
    fontSize: tokens.fontSizeBase200,
    fontFamily: tokens.fontFamilyMonospace,
    color: tokens.colorNeutralForeground1,
  },
  formulasList: {
    display: 'flex',
    flexDirection: 'column',
    ...shorthands.gap('8px'),
    maxHeight: '200px',
    overflowY: 'auto',
  },
  formulaItem: {
    ...shorthands.padding('8px', '12px'),
    backgroundColor: tokens.colorNeutralBackground2,
    ...shorthands.borderRadius(tokens.borderRadiusSmall),
  },
  formulaCell: {
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorBrandForeground1,
    marginBottom: '4px',
  },
  formulaCode: {
    fontSize: tokens.fontSizeBase200,
    fontFamily: tokens.fontFamilyMonospace,
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground3,
    ...shorthands.padding('4px', '8px'),
    ...shorthands.borderRadius(tokens.borderRadiusSmall),
    overflowX: 'auto',
    whiteSpace: 'nowrap',
  },
  formulaDescription: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    marginTop: '4px',
  },
  emptyState: {
    textAlign: 'center',
    ...shorthands.padding('48px', '16px'),
    color: tokens.colorNeutralForeground3,
  },
  emptyStateIcon: {
    fontSize: '48px',
    marginBottom: '16px',
  },
  navigateButton: {
    minWidth: 'auto',
  },
});

export interface ModelViewerProps {
  models: FinancialModel[];
  onModelSelect?: (model: FinancialModel) => void;
  onNavigateToRange?: (rangeAddress: string) => void;
}

export const ModelViewer: React.FC<ModelViewerProps> = ({
  models,
  onModelSelect,
  onNavigateToRange,
}) => {
  const styles = useStyles();
  const [expandedModelId, setExpandedModelId] = useState<string | null>(null);

  /**
   * Navigate to a specific range in Excel
   */
  const navigateToRange = useCallback(async (rangeAddress: string) => {
    try {
      await Excel.run(async (context: Excel.ExcelContext) => {
        // Parse range address (format: "Sheet1!A1:B10" or "A1:B10")
        const parts = rangeAddress.split('!');
        let sheetName: string | undefined;
        let address: string;

        if (parts.length === 2) {
          sheetName = parts[0];
          address = parts[1];
        } else {
          address = rangeAddress;
        }

        // Get the worksheet
        const sheet = sheetName
          ? context.workbook.worksheets.getItem(sheetName)
          : context.workbook.worksheets.getActiveWorksheet();

        // Get the range and select it
        const range = sheet.getRange(address);
        range.select();

        await context.sync();
      });

      // Call external handler if provided
      if (onNavigateToRange) {
        onNavigateToRange(rangeAddress);
      }
    } catch (error: any) {
      console.error('Error navigating to range:', error);
      // Could show a toast notification here
    }
  }, [onNavigateToRange]);

  /**
   * Toggle model expansion
   */
  const toggleModelExpansion = useCallback((modelId: string) => {
    setExpandedModelId((prev) => (prev === modelId ? null : modelId));
  }, []);

  /**
   * Handle model card click
   */
  const handleModelClick = useCallback((model: FinancialModel) => {
    toggleModelExpansion(model.id);
    if (onModelSelect) {
      onModelSelect(model);
    }
  }, [toggleModelExpansion, onModelSelect]);

  /**
   * Get badge color based on model type
   */
  const getModelTypeBadgeColor = (type: string): 'success' | 'warning' | 'important' | 'informative' => {
    switch (type) {
      case 'dcf':
        return 'success';
      case 'lbo':
        return 'important';
      case 'scenario':
        return 'warning';
      case 'sensitivity':
        return 'informative';
      default:
        return 'informative';
    }
  };

  if (!models || models.length === 0) {
    return (
      <div className={styles.container}>
        <Text className={styles.header}>Financial Models</Text>
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>
            <DocumentTable16Regular />
          </div>
          <Text>No financial models created yet</Text>
          <Text style={{ marginTop: '8px', fontSize: tokens.fontSizeBase200 }}>
            Start a conversation to create your first financial model
          </Text>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Text className={styles.header}>Financial Models ({models.length})</Text>

      {models.map((model) => {
        const isExpanded = expandedModelId === model.id;

        return (
          <Card
            key={model.id}
            className={styles.modelCard}
            onClick={() => handleModelClick(model)}
          >
            <div className={styles.modelHeader}>
              <div style={{ flex: 1 }}>
                <Text className={styles.modelTitle}>{model.name}</Text>
                {model.description && (
                  <Text className={styles.modelDescription}>{model.description}</Text>
                )}
              </div>
              <Badge
                appearance="filled"
                color={getModelTypeBadgeColor(model.type)}
              >
                {model.type.toUpperCase()}
              </Badge>
            </div>

            <div className={styles.modelMeta}>
              <div className={styles.metaRow}>
                <Calendar16Regular className={styles.metaIcon} />
                <Text>Created: {formatDate(model.createdAt, 'long')}</Text>
              </div>
              {model.ranges.output && (
                <div className={styles.metaRow}>
                  <Location16Regular className={styles.metaIcon} />
                  <Text>Range: {formatRangeAddress(model.ranges.output)}</Text>
                </div>
              )}
              {model.formulas && model.formulas.length > 0 && (
                <div className={styles.metaRow}>
                  <Code16Regular className={styles.metaIcon} />
                  <Text>{model.formulas.length} formulas</Text>
                </div>
              )}
            </div>

            {isExpanded && (
              <>
                <Divider style={{ marginTop: '16px', marginBottom: '16px' }} />

                {/* Ranges Section */}
                {model.ranges && Object.keys(model.ranges).length > 0 && (
                  <div className={styles.section}>
                    <Text className={styles.sectionTitle}>Affected Ranges</Text>
                    <div className={styles.rangesList}>
                      {Object.entries(model.ranges).map(([key, address]) => {
                        if (!address) return null;
                        return (
                          <div
                            key={key}
                            className={styles.rangeItem}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigateToRange(address);
                            }}
                          >
                            <div>
                              <Text className={styles.rangeLabel}>
                                {key.charAt(0).toUpperCase() + key.slice(1)}:
                              </Text>
                              <Text className={styles.rangeAddress}> {address}</Text>
                            </div>
                            <Button
                              appearance="subtle"
                              size="small"
                              icon={<ChevronRight16Regular />}
                              className={styles.navigateButton}
                              title="Navigate to range"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Formulas Section */}
                {model.formulas && model.formulas.length > 0 && (
                  <div className={styles.section}>
                    <Text className={styles.sectionTitle}>
                      Formulas ({model.formulas.length})
                    </Text>
                    <div className={styles.formulasList}>
                      {model.formulas.slice(0, 10).map((formula: FormulaDefinition, index: number) => (
                        <div key={index} className={styles.formulaItem}>
                          <Text className={styles.formulaCell}>{formula.cell}</Text>
                          <div className={styles.formulaCode}>{formula.formula}</div>
                          {formula.description && (
                            <Text className={styles.formulaDescription}>
                              {formula.description}
                            </Text>
                          )}
                        </div>
                      ))}
                      {model.formulas.length > 10 && (
                        <Text
                          style={{
                            fontSize: tokens.fontSizeBase200,
                            color: tokens.colorNeutralForeground3,
                            textAlign: 'center',
                            marginTop: '8px',
                          }}
                        >
                          ... and {model.formulas.length - 10} more formulas
                        </Text>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </Card>
        );
      })}
    </div>
  );
};

export default ModelViewer;
