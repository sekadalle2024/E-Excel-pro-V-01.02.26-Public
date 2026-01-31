/**
 * Demo file showing usage of shared UI components
 * This file demonstrates LoadingSpinner and ErrorBoundary components
 */

import React, { useState } from 'react';
import { LoadingSpinner, ErrorBoundary } from './src/taskpane/components/Shared';
import { Button } from '@fluentui/react-components';

// Example 1: LoadingSpinner with different sizes
export const LoadingSpinnerDemo = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '20px' }}>
      <h2>LoadingSpinner Examples</h2>
      
      {/* Small spinner */}
      <div>
        <h3>Small Spinner</h3>
        <LoadingSpinner size="small" label="Loading data..." />
      </div>
      
      {/* Medium spinner (default) */}
      <div>
        <h3>Medium Spinner (Default)</h3>
        <LoadingSpinner label="Processing request..." />
      </div>
      
      {/* Large spinner */}
      <div>
        <h3>Large Spinner</h3>
        <LoadingSpinner size="large" label="Generating financial model..." />
      </div>
      
      {/* Spinner without label */}
      <div>
        <h3>Spinner Without Label</h3>
        <LoadingSpinner size="medium" />
      </div>
      
      {/* Custom positioned spinner */}
      <div>
        <h3>Custom Positioned Spinner</h3>
        <LoadingSpinner 
          size="medium" 
          label="Custom position" 
          className="custom-spinner"
        />
      </div>
    </div>
  );
};

// Example 2: ErrorBoundary usage
const ProblematicComponent = ({ shouldError }: { shouldError: boolean }) => {
  if (shouldError) {
    throw new Error('This is a test error from ProblematicComponent');
  }
  
  return <div>Component is working fine!</div>;
};

export const ErrorBoundaryDemo = () => {
  const [shouldError, setShouldError] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  
  return (
    <div style={{ padding: '20px' }}>
      <h2>ErrorBoundary Example</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <Button 
          appearance="primary" 
          onClick={() => setShouldError(!shouldError)}
        >
          {shouldError ? 'Fix Component' : 'Trigger Error'}
        </Button>
        
        <Button 
          appearance="secondary" 
          onClick={() => setShowDetails(!showDetails)}
          style={{ marginLeft: '10px' }}
        >
          {showDetails ? 'Hide Details' : 'Show Details'}
        </Button>
      </div>
      
      <ErrorBoundary 
        showDetails={showDetails}
        onError={(error, errorInfo) => {
          console.log('Error caught by boundary:', error);
          console.log('Error info:', errorInfo);
        }}
      >
        <ProblematicComponent shouldError={shouldError} />
      </ErrorBoundary>
    </div>
  );
};

// Example 3: ErrorBoundary with custom fallback
export const ErrorBoundaryCustomFallbackDemo = () => {
  const [shouldError, setShouldError] = useState(false);
  
  return (
    <div style={{ padding: '20px' }}>
      <h2>ErrorBoundary with Custom Fallback</h2>
      
      <Button 
        appearance="primary" 
        onClick={() => setShouldError(!shouldError)}
        style={{ marginBottom: '20px' }}
      >
        {shouldError ? 'Fix Component' : 'Trigger Error'}
      </Button>
      
      <ErrorBoundary
        fallback={(error, errorInfo, retry) => (
          <div style={{ 
            padding: '20px', 
            backgroundColor: '#fff3cd', 
            border: '1px solid #ffc107',
            borderRadius: '4px'
          }}>
            <h3>Custom Error UI</h3>
            <p>Oops! Something went wrong: {error.message}</p>
            <Button onClick={retry}>Try Again</Button>
          </div>
        )}
      >
        <ProblematicComponent shouldError={shouldError} />
      </ErrorBoundary>
    </div>
  );
};

// Example 4: Combining LoadingSpinner with ErrorBoundary
export const CombinedDemo = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [shouldError, setShouldError] = useState(false);
  
  const simulateAsyncOperation = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 2000);
  };
  
  return (
    <div style={{ padding: '20px' }}>
      <h2>Combined LoadingSpinner and ErrorBoundary</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <Button 
          appearance="primary" 
          onClick={simulateAsyncOperation}
          disabled={isLoading}
        >
          Start Loading
        </Button>
        
        <Button 
          appearance="secondary" 
          onClick={() => setShouldError(!shouldError)}
          style={{ marginLeft: '10px' }}
        >
          {shouldError ? 'Fix Error' : 'Trigger Error'}
        </Button>
      </div>
      
      <ErrorBoundary>
        {isLoading ? (
          <LoadingSpinner 
            size="large" 
            label="Processing your request..." 
          />
        ) : (
          <ProblematicComponent shouldError={shouldError} />
        )}
      </ErrorBoundary>
    </div>
  );
};

// Example 5: Real-world usage in a data fetching component
interface DataFetcherProps {
  url: string;
}

const DataFetcher: React.FC<DataFetcherProps> = ({ url }) => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [url]);
  
  if (isLoading) {
    return <LoadingSpinner size="medium" label="Fetching data..." />;
  }
  
  if (error) {
    throw error; // Let ErrorBoundary catch it
  }
  
  return (
    <div>
      <h3>Data loaded successfully!</h3>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
};

export const RealWorldDemo = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h2>Real-world Data Fetching Example</h2>
      
      <ErrorBoundary
        onError={(error) => {
          // Log to analytics service
          console.error('Data fetch failed:', error);
        }}
      >
        <DataFetcher url="https://api.example.com/data" />
      </ErrorBoundary>
    </div>
  );
};

// Export all demos
export default {
  LoadingSpinnerDemo,
  ErrorBoundaryDemo,
  ErrorBoundaryCustomFallbackDemo,
  CombinedDemo,
  RealWorldDemo,
};
