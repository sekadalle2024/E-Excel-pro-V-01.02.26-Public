# Shared UI Components

This directory contains reusable UI components used throughout the AI Financial Modeler taskpane.

## Components

### LoadingSpinner

A flexible loading spinner component built on Fluent UI's Spinner component.

**Features:**
- Multiple size variants (tiny, extra-small, small, medium, large, extra-large, huge)
- Optional custom labels
- Custom positioning support
- Consistent styling with Excel's design system

**Usage:**
```tsx
import { LoadingSpinner } from '@/components/Shared';

// Basic usage
<LoadingSpinner />

// With size and label
<LoadingSpinner size="large" label="Loading financial data..." />

// With custom positioning
<LoadingSpinner 
  size="medium" 
  label="Processing..." 
  className="custom-position"
/>
```

**Props:**
- `size?: LoadingSpinnerSize` - Size variant (default: 'medium')
- `label?: string` - Optional label displayed below spinner
- `className?: string` - Custom CSS class for positioning
- `spinnerProps?: Partial<SpinnerProps>` - Additional Fluent UI Spinner props

### ErrorBoundary

A React error boundary component that catches errors in child components and displays a fallback UI.

**Features:**
- Catches React component errors and prevents full app crashes
- Displays user-friendly error message with retry functionality
- Logs errors to console and backend
- Supports custom fallback UI
- Shows error details in development mode
- Provides reload and retry options

**Usage:**
```tsx
import ErrorBoundary from '@/components/Shared/ErrorBoundary';

// Basic usage
<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>

// With error callback
<ErrorBoundary 
  onError={(error, errorInfo) => {
    console.log('Error caught:', error);
  }}
>
  <YourComponent />
</ErrorBoundary>

// With custom fallback
<ErrorBoundary
  fallback={(error, errorInfo, retry) => (
    <div>
      <h3>Custom Error UI</h3>
      <p>{error.message}</p>
      <button onClick={retry}>Try Again</button>
    </div>
  )}
>
  <YourComponent />
</ErrorBoundary>

// Control error details visibility
<ErrorBoundary showDetails={false}>
  <YourComponent />
</ErrorBoundary>
```

**Props:**
- `children: ReactNode` - Components to wrap with error boundary
- `fallback?: (error, errorInfo, retry) => ReactNode` - Custom fallback UI
- `onError?: (error, errorInfo) => void` - Callback when error is caught
- `showDetails?: boolean` - Show error stack traces (default: true in dev, false in prod)

**Error Logging:**
The ErrorBoundary automatically logs errors to:
1. Browser console (always)
2. Backend API endpoint `/api/errors` (if available)

The backend logging includes:
- Error message and stack trace
- Component stack trace
- Timestamp
- User agent information

## Design Decisions

### LoadingSpinner
- Uses Fluent UI v9 components for consistency with Excel
- Supports all Fluent UI Spinner sizes for flexibility
- Container height adjusts based on size for proper spacing
- Label styling matches Office design language

### ErrorBoundary
- Implements React's error boundary lifecycle methods
- Provides both default and custom fallback options
- Gracefully handles backend logging failures
- Uses emoji icon (⚠️) for broad compatibility
- Includes both "Try Again" (re-render) and "Reload Page" (full refresh) options

## Requirements Mapping

- **LoadingSpinner**: Requirement 6.1 (Fluent UI components, responsive interface)
- **ErrorBoundary**: Requirement 8.4 (Error boundaries prevent crashes)

## Testing

See `demo-shared-components.tsx` for comprehensive usage examples including:
- Different spinner sizes and configurations
- Error boundary with various scenarios
- Custom fallback UI examples
- Real-world data fetching patterns
- Combined usage of both components
