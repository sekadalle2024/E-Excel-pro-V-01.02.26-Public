import React from 'react';
import { Spinner, SpinnerProps, makeStyles, tokens } from '@fluentui/react-components';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingVerticalM,
  },
  label: {
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground2,
  },
  small: {
    minHeight: '40px',
  },
  medium: {
    minHeight: '80px',
  },
  large: {
    minHeight: '120px',
  },
});

export type LoadingSpinnerSize = 'tiny' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large' | 'huge';

export interface LoadingSpinnerProps {
  /**
   * Size variant for the spinner
   * @default 'medium'
   */
  size?: LoadingSpinnerSize;
  
  /**
   * Optional label to display below the spinner
   */
  label?: string;
  
  /**
   * Custom positioning class
   */
  className?: string;
  
  /**
   * Additional props to pass to the Fluent UI Spinner
   */
  spinnerProps?: Partial<SpinnerProps>;
}

/**
 * LoadingSpinner component using Fluent UI Spinner
 * Supports multiple size variants and custom labels
 */
export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  label,
  className,
  spinnerProps,
}) => {
  const styles = useStyles();
  
  // Map size to container height class
  const sizeClass = size === 'tiny' || size === 'extra-small' || size === 'small' 
    ? styles.small 
    : size === 'medium' 
    ? styles.medium 
    : styles.large;
  
  return (
    <div className={`${styles.container} ${sizeClass} ${className || ''}`}>
      <Spinner 
        size={size} 
        {...spinnerProps}
      />
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
};

export default LoadingSpinner;
