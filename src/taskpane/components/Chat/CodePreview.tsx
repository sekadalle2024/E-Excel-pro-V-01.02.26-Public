/**
 * CodePreview Component - Display and execute generated Office.js code
 * 
 * Features:
 * - Prism.js syntax highlighting for JavaScript
 * - Copy-to-clipboard button
 * - Execute and cancel buttons
 * - Execution status display (pending, running, success, error)
 * - Display execution results and affected ranges
 */

import React, { useEffect, useRef, useState } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/themes/prism-tomorrow.css';
import {
  makeStyles,
  tokens,
  Button,
  Badge,
  Text,
  Tooltip,
} from '@fluentui/react-components';
import {
  CopyRegular,
  PlayRegular,
  DismissRegular,
  CheckmarkCircleRegular,
  ErrorCircleRegular,
} from '@fluentui/react-icons';
import { ExecutionResult } from '../../../shared/types/excel';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px',
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  headerActions: {
    display: 'flex',
    gap: '8px',
  },
  codeBlock: {
    position: 'relative',
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    overflow: 'auto',
    maxHeight: '400px',
  },
  code: {
    margin: '0',
    padding: '16px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase300,
    fontFamily: tokens.fontFamilyMonospace,
  },
  actions: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
  },
  statusContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px',
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  statusIcon: {
    fontSize: '20px',
  },
  statusSuccess: {
    color: tokens.colorPaletteGreenForeground2,
  },
  statusError: {
    color: tokens.colorPaletteRedForeground2,
  },
  statusText: {
    flex: 1,
    fontSize: tokens.fontSizeBase300,
  },
  resultDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    marginTop: '8px',
  },
  resultItem: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
});

export interface CodePreviewProps {
  code: string;
  executionStatus?: 'pending' | 'executing' | 'success' | 'error';
  executionResult?: ExecutionResult;
  onExecute?: () => void;
  onCancel?: () => void;
  showActions?: boolean;
}

export const CodePreview: React.FC<CodePreviewProps> = ({
  code,
  executionStatus = 'pending',
  executionResult,
  onExecute,
  onCancel,
  showActions = true,
}) => {
  const styles = useStyles();
  const codeRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  // Apply syntax highlighting
  useEffect(() => {
    if (codeRef.current) {
      Prism.highlightElement(codeRef.current);
    }
  }, [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  const renderStatus = () => {
    switch (executionStatus) {
      case 'executing':
        return (
          <div className={styles.statusContainer}>
            <Badge appearance="tint" color="informative">
              Executing...
            </Badge>
            <Text className={styles.statusText}>
              Running code in Excel...
            </Text>
          </div>
        );

      case 'success':
        return (
          <div className={styles.statusContainer}>
            <CheckmarkCircleRegular className={`${styles.statusIcon} ${styles.statusSuccess}`} />
            <div style={{ flex: 1 }}>
              <Text className={styles.statusText}>
                Code executed successfully
              </Text>
              {executionResult && (
                <div className={styles.resultDetails}>
                  {executionResult.executionTime !== undefined && (
                    <Text className={styles.resultItem}>
                      Execution time: {executionResult.executionTime.toFixed(2)}ms
                    </Text>
                  )}
                  {executionResult.affectedRanges && executionResult.affectedRanges.length > 0 && (
                    <Text className={styles.resultItem}>
                      Affected ranges: {executionResult.affectedRanges.join(', ')}
                    </Text>
                  )}
                  {executionResult.summary && (
                    <>
                      {executionResult.summary.cellsModified > 0 && (
                        <Text className={styles.resultItem}>
                          Cells modified: {executionResult.summary.cellsModified}
                        </Text>
                      )}
                      {executionResult.summary.formulasAdded > 0 && (
                        <Text className={styles.resultItem}>
                          Formulas added: {executionResult.summary.formulasAdded}
                        </Text>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        );

      case 'error':
        return (
          <div className={styles.statusContainer}>
            <ErrorCircleRegular className={`${styles.statusIcon} ${styles.statusError}`} />
            <div style={{ flex: 1 }}>
              <Text className={styles.statusText}>
                Execution failed
              </Text>
              {executionResult?.error && (
                <Text className={styles.resultItem}>
                  {executionResult.error}
                </Text>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Text className={styles.headerTitle}>Generated Code</Text>
        <div className={styles.headerActions}>
          <Tooltip content={copied ? 'Copied!' : 'Copy to clipboard'} relationship="label">
            <Button
              appearance="subtle"
              icon={<CopyRegular />}
              onClick={handleCopy}
              size="small"
            />
          </Tooltip>
        </div>
      </div>

      <div className={styles.codeBlock}>
        <pre className={styles.code}>
          <code ref={codeRef} className="language-javascript">
            {code}
          </code>
        </pre>
      </div>

      {renderStatus()}

      {showActions && executionStatus === 'pending' && (
        <div className={styles.actions}>
          {onCancel && (
            <Button
              appearance="secondary"
              icon={<DismissRegular />}
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
          {onExecute && (
            <Button
              appearance="primary"
              icon={<PlayRegular />}
              onClick={onExecute}
            >
              Execute in Excel
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
